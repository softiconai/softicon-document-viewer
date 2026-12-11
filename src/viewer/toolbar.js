import { toolbarText } from './messages';
import { ICONS } from './icons';
import FindBar from './find';
import Side from './side';

export const ZOOMS = [ 0.5, 0.75, 1, 1.25, 1.5, 2, 3 ];

// The buttons in the file card's .aldv_tools: contents, zoom, a page counter with its link, search, print and fullscreen.
// A viewer passes what it supports: { zoom( level ), pages: count, search: { find, clear } (see find.js),
// contents (see side.js), print() → Promise }; the toolbar calls back and the viewer reports the page it shows
// with toolbar.page( n ). Contents, Print and the page link are on only when the block turns them on (from 1.7.0,
// so a block saved before keeps the toolbar it had); zoom, search and fullscreen are on unless turned off.
export default class Toolbar {
	constructor( viewer, { zoom = null, pages = 0, search = null, contents = null, print = null } = {} ) {
		this.viewer = viewer;
		this.root = viewer.root;
		this.doc = viewer.doc;
		this.win = viewer.win;
		this.box = this.root.querySelector( '.aldv_tools' );
		this.level = 1;
		this.offs = [];
		if ( ! this.box ) {
			return;
		}
		const text = toolbarText();
		const config = viewer.config;

		if ( contents && true === config.contents ) {
			this.side = new Side( this, contents );
			this.sideButton = this.button( 'contents', text.contents, () => {
				this.side.toggle();
				this.sideChanged();
			} );
			this.sideButton.setAttribute( 'aria-expanded', 'false' );
			this.box.append( this.sideButton );
			this.listen( this.win, 'resize', () => this.side.layout() );
		}
		if ( zoom && false !== config.zoom ) {
			this.onZoom = zoom;
			this.out = this.button( 'zoomOut', text.zoomOut, () => this.zoom( -1 ) );
			this.levelButton = this.button( '', text.zoomReset( '100%' ), () => this.zoom( 0 ) );
			this.levelButton.classList.add( 'aldv_zoom_level' );
			this.in = this.button( 'zoomIn', text.zoomIn, () => this.zoom( 1 ) );
			this.box.append( this.out, this.levelButton, this.in );
			this.showLevel();
		}
		if ( pages > 1 ) {
			this.pages = pages;
			this.counter = this.doc.createElement( 'span' );
			this.counter.className = 'aldv_pages_count';
			this.box.append( this.counter );
			// not in the editor, whose address is not the page's; config.link says which document of the page this is
			if ( true === config.pagelink && config.link && ! viewer.editor ) {
				this.linkButton = this.button( 'link', text.pageLink( 1 ), () => this.copyLink() );
				this.box.append( this.linkButton );
			}
			this.page( 1 );
		}
		if ( search && false !== config.search ) {
			this.finder = new FindBar( this, search );
			this.box.append( this.finder.button );
		}
		if ( print && true === config.print ) {
			this.printButton = this.button( 'print', text.print, () => this.print( print ) );
			this.box.append( this.printButton );
		}
		// a screen reader hears "Link copied"
		if ( this.linkButton ) {
			this.status = this.doc.createElement( 'span' );
			this.status.className = 'aldv_sr';
			this.status.setAttribute( 'role', 'status' );
			this.box.append( this.status );
		}
		// not in the editor: its canvas is an iframe without fullscreen rights
		if ( false !== config.fullscreen && ! viewer.editor ) {
			this.full = this.button( 'fullscreen', text.fullscreen, () => this.toggleFullscreen() );
			this.box.append( this.full );
			this.listen( this.doc, 'fullscreenchange', () => this.fullscreenChanged() );
			this.listen( this.doc, 'webkitfullscreenchange', () => this.fullscreenChanged() );
		}
	}

	listen( target, type, handler ) {
		target.addEventListener( type, handler );
		this.offs.push( () => target.removeEventListener( type, handler ) );
	}

	button( name, label, onClick ) {
		const button = this.doc.createElement( 'button' );
		button.type = 'button';
		button.className = 'aldv_btn' + ( name ? ' aldv_btn_' + name : '' );
		button.setAttribute( 'aria-label', label );
		button.title = label;
		if ( name ) {
			button.innerHTML = ICONS[ name ];
		}
		button.addEventListener( 'click', onClick );
		return button;
	}

	// one step in or out, 0 back to 100%
	zoom( step ) {
		const index = ZOOMS.indexOf( this.level );
		this.level = 0 === step ? 1 : ZOOMS[ Math.min( ZOOMS.length - 1, Math.max( 0, index + step ) ) ];
		this.onZoom( this.level );
		this.showLevel();
	}

	showLevel() {
		const level = Math.round( this.level * 100 ) + '%';
		this.levelButton.textContent = level;
		this.levelButton.setAttribute( 'aria-label', toolbarText().zoomReset( level ) );
		this.levelButton.title = this.levelButton.getAttribute( 'aria-label' );
		this.out.disabled = this.level === ZOOMS[ 0 ];
		this.in.disabled = this.level === ZOOMS[ ZOOMS.length - 1 ];
	}

	page( n ) {
		if ( ! this.counter || n === this.current ) {
			return;
		}
		this.current = n;
		this.counter.textContent = n + ' / ' + this.pages;
		this.counter.setAttribute( 'aria-label', toolbarText().page( n, this.pages ) );
		if ( this.linkButton ) {
			this.linkButton.setAttribute( 'aria-label', toolbarText().pageLink( n ) );
			this.linkButton.title = this.linkButton.getAttribute( 'aria-label' );
		}
		this.side?.current( n );
	}

	// the room a page or heading scrolled into view needs at the top: below the toolbar while it sticks
	// to the top of the screen (Auto height, and the admin bar above it), else a small gap
	scrollGap() {
		// the document scrolls in its own box (fixed height, lightbox, fullscreen): the card is not over the pages
		const stage = this.root.querySelector( '.aldv_stage' );
		if ( stage && /auto|scroll/.test( this.win.getComputedStyle( stage ).overflowY ) && stage.scrollHeight > stage.clientHeight ) {
			return 16;
		}
		const card = this.root.querySelector( '.aldv_file' );
		const style = card && this.win.getComputedStyle( card );
		return style && 'sticky' === style.position ? ( parseFloat( style.top ) || 0 ) + card.offsetHeight + 16 : 16;
	}

	sideChanged() {
		const open = this.side.isOpen();
		this.sideButton.setAttribute( 'aria-expanded', open ? 'true' : 'false' );
		this.sideButton.classList.toggle( 'aldv_on', open );
	}

	// this page's address with #page=3, and &doc=2 when it is not the first document with pages here
	pageUrl( n ) {
		const url = new URL( this.win.location.href );
		url.hash = 'page=' + n + ( '1' === String( this.viewer.config.link ) ? '' : '&doc=' + encodeURIComponent( this.viewer.config.link ) );
		return url.toString();
	}

	async copyLink() {
		const url = this.pageUrl( this.current || 1 );
		let copied = false;
		try {
			await this.win.navigator.clipboard.writeText( url );
			copied = true;
		} catch ( e ) {
			// no clipboard API (a page without https): the old way
			const field = this.doc.createElement( 'textarea' );
			field.value = url;
			field.setAttribute( 'readonly', '' );
			Object.assign( field.style, { position: 'fixed', top: '0', left: '0', opacity: '0' } );
			this.doc.body.append( field );
			field.select();
			try {
				copied = this.doc.execCommand( 'copy' );
			} catch ( error ) {
				copied = false;
			}
			field.remove();
			this.linkButton.focus();
		}
		if ( ! copied ) {
			// the visitor can still copy it by hand from the address bar
			this.win.history.replaceState( this.win.history.state, '', url );
			return;
		}
		const done = toolbarText().linkCopied;
		this.linkButton.dataset.tip = done;
		this.status.textContent = done;
		clearTimeout( this.tipTimer );
		this.tipTimer = setTimeout( () => {
			delete this.linkButton.dataset.tip;
			this.status.textContent = '';
		}, 1800 );
	}

	// the viewer makes a copy for paper (print.js); the button waits meanwhile, a long PDF takes a moment
	async print( print ) {
		const button = this.printButton;
		if ( button.getAttribute( 'aria-busy' ) ) {
			return;
		}
		const text = toolbarText();
		button.setAttribute( 'aria-busy', 'true' );
		button.title = text.printing;
		button.setAttribute( 'aria-label', text.printing );
		try {
			await print();
		} catch ( error ) {
			// eslint-disable-next-line no-console
			console.error( 'SoftIcon Document Viewer:', error );
		}
		button.removeAttribute( 'aria-busy' );
		button.title = text.print;
		button.setAttribute( 'aria-label', text.print );
	}

	isFull() {
		return this.doc.fullscreenElement === this.root || this.doc.webkitFullscreenElement === this.root || this.root.classList.contains( 'aldv_full' );
	}

	// the Fullscreen API where there is one; iPhones have none for elements, so the block then fills the window
	toggleFullscreen() {
		if ( this.isFull() ) {
			if ( this.root.classList.contains( 'aldv_full' ) ) {
				this.cssFullscreen( false );
			} else {
				( this.doc.exitFullscreen || this.doc.webkitExitFullscreen ).call( this.doc );
			}
			return;
		}
		const request = this.root.requestFullscreen || this.root.webkitRequestFullscreen;
		if ( request ) {
			Promise.resolve( request.call( this.root ) ).catch( () => this.cssFullscreen( true ) );
		} else {
			this.cssFullscreen( true );
		}
	}

	cssFullscreen( on ) {
		this.root.classList.toggle( 'aldv_full', on );
		this.doc.documentElement.classList.toggle( 'aldv_locked', on );
		if ( on ) {
			this.escape = ( event ) => 'Escape' === event.key && this.cssFullscreen( false );
			this.doc.addEventListener( 'keydown', this.escape );
			// a popup or page transition can remove the block without destroy(): the page gets its scrolling back
			this.gone = new this.win.MutationObserver( () => ! this.root.isConnected && this.cssFullscreen( false ) );
			this.gone.observe( this.doc.body, { childList: true, subtree: true } );
		} else {
			if ( this.escape ) {
				this.doc.removeEventListener( 'keydown', this.escape );
				this.escape = null;
			}
			this.gone?.disconnect();
			this.gone = null;
		}
		this.fullscreenChanged();
	}

	fullscreenChanged() {
		const on = this.isFull();
		this.root.classList.toggle( 'aldv_is_full', on );
		const label = on ? toolbarText().exitFullscreen : toolbarText().fullscreen;
		this.full.innerHTML = ICONS[ on ? 'exitFullscreen' : 'fullscreen' ];
		this.full.setAttribute( 'aria-label', label );
		this.full.title = label;
		this.viewer.fullscreen?.( on );
		this.side?.layout();
	}

	destroy() {
		if ( this.root.classList.contains( 'aldv_full' ) ) {
			this.cssFullscreen( false );
		}
		this.offs.forEach( ( off ) => off() );
		clearTimeout( this.tipTimer );
		this.finder?.destroy();
		this.side?.destroy();
		this.box?.replaceChildren();
		this.root.classList.remove( 'aldv_is_full' );
	}
}
