import { PptxViewer, RECOMMENDED_ZIP_LIMITS, buildPresentation, parseZip } from '@aiden0z/pptx-renderer';
import { pageLabel } from './messages';
import { loadFile } from './loadFile';
import { zipTooBig } from './zipCheck';
import Toolbar from './toolbar';
import { safeHref } from './safeUrl';
import { LIMIT, findAll, indexParts, segments } from './find';

// a broken or hostile file cannot make the page build thousands of slides
const MAX_SLIDES = 500;

// an encrypted PowerPoint file (a password to open) is an OLE compound file, not a zip
const OLE = [ 0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1 ];
const isOle = ( buffer ) => buffer.byteLength >= 8 && OLE.every( ( byte, i ) => new Uint8Array( buffer, 0, 8 )[ i ] === byte );

// a search result does not run from one of these into the next
const BLOCKS = 'p, li, td, th, div, tr, table';

// CSS that would load something: url(), image-set() and the like, @import, or an escape that could spell one;
// a reference to a part of the same picture, url(#id), is fine
const OWN_REF = /url\(\s*["']?#[^)"'\\]*["']?\s*\)/gi;
const LOADS = /\\|url\(|image-set\(|image\(|src\(|@import/i;
const loads = ( css ) => LOADS.test( css.replace( OWN_REF, '' ) );

// An SVG picture from the file gets a blob: url of this site; opened in a new tab it would run as the site.
// Only SVG elements stay, without scripts, event handlers, outside links or CSS that loads anything.
const SVG_NS = 'http://www.w3.org/2000/svg';
const SVG_UNSAFE = 'script, foreignObject, iframe, frame, embed, object, set, animate, animateMotion, animateTransform, handler, listener';
const SVG_LOCAL = /^(#|data:image\/(png|jpe?g|gif|webp);)/i;
const cleanSvg = ( bytes, win ) => {
	const text = new win.TextDecoder().decode( bytes );
	const doc = new win.DOMParser().parseFromString( text, 'image/svg+xml' );
	const svg = doc.documentElement;
	if ( ! svg || 'svg' !== svg.localName || SVG_NS !== svg.namespaceURI || doc.querySelector( 'parsererror' ) ) {
		return null;
	}
	doc.querySelectorAll( SVG_UNSAFE ).forEach( ( el ) => el.remove() );
	[ svg, ...svg.querySelectorAll( '*' ) ].forEach( ( el ) => {
		// an XHTML <img>, <meta> or <form> is not drawn, but still loads or acts
		if ( SVG_NS !== el.namespaceURI ) {
			el.remove();
			return;
		}
		for ( const { name, value } of [ ...el.attributes ] ) {
			const lower = name.toLowerCase();
			if ( lower.startsWith( 'on' ) || ( ( 'href' === lower || lower.endsWith( ':href' ) ) && ! SVG_LOCAL.test( value.trim() ) ) || loads( value ) ) {
				el.removeAttribute( name );
			}
		}
		if ( 'style' === el.localName && loads( el.textContent ) ) {
			el.remove();
		}
	} );
	return new win.TextEncoder().encode( new win.XMLSerializer().serializeToString( svg ) );
};

// The library puts a colour from the file into the slide's CSS as "#" + its text, unchecked: a gradient stop like
// `000 0%, #000 100%), url(https://…), linear-gradient(#000` would load a picture from another site.
// Before the library reads the XML, every colour must be hex digits or a plain name (system and preset colours).
const HEX = /^[0-9a-f]{6}$/i;
const NAME = /^[a-z0-9]{1,40}$/i;
const COLORS = {
	srgbClr: { val: HEX, lastClr: HEX },
	sysClr: { val: NAME, lastClr: HEX },
	prstClr: { val: NAME },
	schemeClr: { val: NAME },
};
const XML_MAPS = [ 'slides', 'slideLayouts', 'slideMasters', 'themes', 'themeOverrides', 'charts', 'chartStyles', 'chartColors', 'diagramDrawings' ];
const cleanColors = ( xml, win ) => {
	if ( 'string' !== typeof xml || ! /Clr\b/.test( xml ) ) {
		return xml;
	}
	const doc = new win.DOMParser().parseFromString( xml, 'application/xml' );
	if ( doc.querySelector( 'parsererror' ) ) {
		return '';
	}
	let changed = false;
	Object.entries( COLORS ).forEach( ( [ tag, attrs ] ) => [ ...doc.getElementsByTagNameNS( '*', tag ) ].forEach( ( el ) => {
		Object.entries( attrs ).forEach( ( [ attr, ok ] ) => {
			if ( el.hasAttribute( attr ) && ! ok.test( el.getAttribute( attr ) ) ) {
				el.setAttribute( attr, HEX === ok ? '000000' : 'black' );
				changed = true;
			}
		} );
	} ) );
	return changed ? new win.XMLSerializer().serializeToString( doc ) : xml;
};

// the parts of the file the library draws from, made safe first: colours checked, SVG pictures cleaned
// (an .svgz picture cannot be read here, so it goes)
const cleanFiles = ( files, win ) => {
	XML_MAPS.forEach( ( part ) => files[ part ]?.forEach( ( xml, path ) => files[ part ].set( path, cleanColors( xml, win ) ) ) );
	files.presentation = cleanColors( files.presentation, win );
	files.tableStyles = cleanColors( files.tableStyles, win );
	[ ...files.media.keys() ].forEach( ( path ) => {
		if ( /\.svgz?$/i.test( path ) ) {
			const clean = /\.svg$/i.test( path ) && cleanSvg( files.media.get( path ), win );
			if ( clean ) {
				files.media.set( path, clean );
			} else {
				files.media.delete( path );
			}
		}
	} );
};

// PowerPoint (pptx): every slide one below the other, drawn as HTML and SVG, so its words can be searched
// and read by screen readers; zoom, a slide counter and search in the toolbar
export default class Pptx {
	constructor( root, config, { editor = false } = {} ) {
		this.root = root;
		this.editor = editor;
		this.doc = root.ownerDocument;
		this.win = this.doc.defaultView || window;
		this.config = config;
		this.marks = [];
		this.destroyed = false;
	}

	async init() {
		this.stage = this.root.querySelector( '.aldv_stage' );
		const loading = this.doc.createElement( 'div' );
		loading.className = 'aldv_loading';
		loading.innerHTML = '<span class="aldv_spinner"></span>';
		this.stage.replaceChildren( loading );
		this.stage.hidden = false;
		this.root.classList.add( 'aldv_open' );

		let presentation;
		try {
			this.abort = new this.win.AbortController();
			const blob = await loadFile( this.config.url, this.abort.signal );
			const buffer = await blob.arrayBuffer();
			if ( isOle( buffer ) ) {
				throw Object.assign( new Error( 'Encrypted file' ), { aldvReason: 'password' } );
			}
			// a zip bomb is refused before anything is unpacked
			if ( zipTooBig( buffer ) ) {
				throw Object.assign( new Error( 'Unpacks too large' ), { aldvReason: 'large' } );
			}
			const files = await parseZip( buffer, RECOMMENDED_ZIP_LIMITS );
			cleanFiles( files, this.win );
			presentation = buildPresentation( files );
			if ( ! presentation.slides?.length ) {
				throw new Error( 'No slides' );
			}
		} catch ( error ) {
			if ( this.destroyed ) {
				return;
			}
			error.aldvReason = error.aldvReason || ( 'AbortError' === error.name || 'TypeError' === error.name ? '' : 'invalid' );
			throw error;
		}
		if ( ! this.destroyed ) {
			await this.show( presentation );
		}
	}

	async show( presentation ) {
		presentation.slides = presentation.slides.slice( 0, MAX_SLIDES );
		this.host = this.doc.createElement( 'div' );
		this.host.className = 'aldv_slides';
		this.stage.replaceChildren( this.host );

		this.viewer = new PptxViewer( this.host, {
			fitMode: 'contain',
			// pictures linked from other sites stay out: nothing leaves the site
			externalMedia: 'block',
			// pdf.js would only draw the PDF preview inside some EMF pictures
			pdfjs: false,
		} );
		this.viewer.on( 'slidechange', ( event ) => this.toolbar?.page( event.detail.index + 1 ) );
		// the slides are drawn anew after zoom and whenever the block changes width (phone turned, fullscreen)
		this.viewer.on( 'rendercomplete', () => this.rendered() );
		this.viewer.load( presentation );
		// every slide is drawn, so search finds and marks words on all of them
		await this.viewer.renderList( { windowed: false, batchSize: 8 } );
		if ( this.destroyed ) {
			return;
		}
		this.root.classList.add( 'aldv_ready' );

		this.toolbar = new Toolbar( this, {
			zoom: ( level ) => this.setZoom( level ),
			pages: this.viewer.slideCount,
			search: { find: ( query ) => this.find( query ), clear: () => this.clearMarks() },
		} );
		// a link to a slide (#page=4) brings the slide into view; Open at page scrolls only the block's own box
		const start = this.config.goto || this.config.start;
		if ( start ) {
			this.jump( start - 1, !! this.config.goto );
		}
	}

	// called by the toolbar
	fullscreen( on ) {
		this.full = on;
	}

	// a slide at the top: a link from outside (#page=) scrolls the browser's page to it too, the start slide
	// (Open at page) only the block's own box
	jump( index, scrollPage = true ) {
		const last = this.viewer.slideCount - 1;
		const slide = this.host?.querySelector( '[data-slide-index="' + Math.max( 0, Math.min( Math.floor( index ) || 0, last ) ) + '"]' );
		if ( ! slide ) {
			return;
		}
		if ( scrollPage ) {
			slide.style.scrollMarginTop = this.toolbar.scrollGap() + 'px';
			slide.scrollIntoView( { block: 'start' } );
			return;
		}
		if ( this.config.fixed || this.full ) {
			this.stage.scrollTop += slide.getBoundingClientRect().top - this.stage.getBoundingClientRect().top - 16;
		}
	}

	// after every drawing: links checked, slides named, and an open search marked again on the new slides
	// (the result shown stays the same, nothing scrolls)
	rendered() {
		if ( this.destroyed || ! this.host ) {
			return;
		}
		this.cleanLinks();
		this.label();
		const finder = this.toolbar?.finder;
		if ( this.lastQuery && finder ) {
			finder.marks = this.find( this.lastQuery );
			if ( finder.current >= finder.marks.length ) {
				finder.current = -1;
			}
			finder.marks[ finder.current ]?.forEach( ( mark ) => mark.classList.add( 'aldv_mark_now' ) );
			finder.showCount();
		}
	}

	// the library keeps only http, https and mailto links; the plugin's own check on top, as in the Word viewer
	cleanLinks() {
		this.host.querySelectorAll( 'a[href]' ).forEach( ( link ) => {
			const href = safeHref( link.getAttribute( 'href' ), this.win );
			if ( null === href || href.startsWith( '#' ) ) {
				link.removeAttribute( 'href' );
			} else {
				link.href = href;
				link.target = '_blank';
				link.rel = 'noopener noreferrer';
			}
		} );
	}

	// "Slide 3 of 12" for screen readers, the same words as a PDF page
	label() {
		const total = this.viewer.slideCount;
		this.host.querySelectorAll( '[data-slide-index]' ).forEach( ( slide ) => {
			const index = Number( slide.dataset.slideIndex );
			if ( ! Number.isNaN( index ) ) {
				slide.setAttribute( 'role', 'group' );
				slide.setAttribute( 'aria-label', pageLabel( index + 1, total ) );
			}
		} );
	}

	// the slides are drawn again at the new size; rendered() marks the search results again
	setZoom( level ) {
		return this.viewer.setZoom( Math.round( level * 100 ) );
	}

	// wraps every result in <mark>, a result over two runs of text in two; the text is read again each time,
	// after the marks of the last search are gone
	find( query ) {
		this.clearMarks();
		this.lastQuery = query;
		const nodes = [];
		const gaps = [];
		let block;
		const walker = this.doc.createTreeWalker( this.host, 4 );
		for ( let node = walker.nextNode(); node; node = walker.nextNode() ) {
			// chart labels and the like are SVG text: marks cannot go there
			if ( ! node.parentElement || node.parentElement.closest( 'svg' ) ) {
				continue;
			}
			const own = node.parentElement.closest( BLOCKS );
			if ( nodes.length && own !== block ) {
				gaps[ nodes.length - 1 ] = true;
			}
			block = own;
			nodes.push( node );
		}
		const { text, map } = indexParts( nodes.map( ( node ) => node.data ), gaps );
		const results = findAll( text, query, LIMIT ).map( ( start ) => segments( map, start, start + query.length ) );
		this.marks = results.map( () => [] );
		// from the end: splitting a text node keeps the start in the node, so the earlier offsets stay right
		for ( let r = results.length - 1; r >= 0; r-- ) {
			for ( let s = results[ r ].length - 1; s >= 0; s-- ) {
				const { part, from, to } = results[ r ][ s ];
				const mark = this.doc.createElement( 'mark' );
				mark.className = 'aldv_mark_text';
				const range = this.doc.createRange();
				range.setStart( nodes[ part ], from );
				range.setEnd( nodes[ part ], to );
				range.surroundContents( mark );
				this.marks[ r ].unshift( mark );
			}
		}
		return this.marks;
	}

	clearMarks() {
		this.lastQuery = '';
		if ( this.marks.length ) {
			this.marks.flat().forEach( ( mark ) => mark.isConnected && mark.replaceWith( ...mark.childNodes ) );
			this.host?.normalize();
		}
		this.marks = [];
	}

	destroy() {
		this.destroyed = true;
		this.toolbar?.destroy();
		this.abort?.abort();
		this.viewer?.destroy();
		if ( this.stage ) {
			this.stage.replaceChildren();
			this.stage.hidden = true;
		}
		this.root.classList.remove( 'aldv_open', 'aldv_ready' );
	}
}
