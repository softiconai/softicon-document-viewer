import { goToPageText, sideText } from './messages';

// a broken or hostile file cannot make the panel build thousands of entries
const MAX_ITEMS = 1000;
const MAX_LEVEL = 4;
// below this width the panel lies over the pages instead of beside them
const NARROW = 700;
// small pages are drawn when they come this close to the panel's visible part
const NEAR = '300px 0px';

// The contents panel beside the pages, opened by the toolbar's Contents button. The viewer gives
// contents: {
//   outline: () → Promise of [ { title, level (0 = top), go() } ] (PDF bookmarks, Word headings),
//   thumbs: { count, ratio, draw( index, width ) → Promise of a canvas, go( index ) } (PDF only)
// }
// It sits inside .aldv_stage, before .aldv_main that holds the viewer's pages: a fixed height, fullscreen
// or a lightbox scroll the stage, so the panel sticks to the top of the stage; with Auto height the stage
// does not scroll and the panel sticks below the toolbar while the page scrolls.
export default class Side {
	constructor( toolbar, contents ) {
		this.toolbar = toolbar;
		this.contents = contents;
		this.doc = toolbar.doc;
		this.win = toolbar.win;
		this.root = toolbar.root;
		this.stage = this.root.querySelector( '.aldv_stage' );
		this.offs = [];
		this.thumbs = [];
		this.drawn = new Set();
		this.queue = Promise.resolve();
		this.destroyed = false;
		this.text = sideText();

		this.panel = this.doc.createElement( 'nav' );
		this.panel.className = 'aldv_side';
		this.panel.setAttribute( 'aria-label', this.text.label );
		this.panel.hidden = true;

		// the viewer's pages move into .aldv_main, so the panel and the pages sit side by side
		this.main = this.doc.createElement( 'div' );
		this.main.className = 'aldv_main';
		this.main.append( ...this.stage.childNodes );
		this.stage.append( this.panel, this.main );
		this.stage.classList.add( 'aldv_has_side' );
	}

	listen( target, type, handler ) {
		target.addEventListener( type, handler );
		this.offs.push( () => target.removeEventListener( type, handler ) );
	}

	isOpen() {
		return ! this.panel.hidden;
	}

	toggle( on = ! this.isOpen() ) {
		if ( on && ! this.built ) {
			this.build();
		}
		this.panel.hidden = ! on;
		this.stage.classList.toggle( 'aldv_side_open', on );
		if ( on ) {
			this.layout();
			this.showCurrent();
		}
		return on;
	}

	// the lists are made on the first open; the outline is read from the file then
	async build() {
		this.built = true;
		const { thumbs } = this.contents;
		let outline = [];
		this.listBox = this.doc.createElement( 'div' );
		this.listBox.className = 'aldv_side_list';
		this.panel.append( this.listBox );
		if ( thumbs ) {
			this.thumbBox = this.doc.createElement( 'div' );
			this.thumbBox.className = 'aldv_side_thumbs';
			this.panel.append( this.thumbBox );
		}
		this.showTab( thumbs ? 'pages' : 'outline' );

		try {
			outline = ( await this.contents.outline?.() ) || [];
		} catch ( e ) {
			outline = [];
		}
		if ( this.destroyed ) {
			return;
		}
		this.fillOutline( outline.slice( 0, MAX_ITEMS ) );
		// a PDF with bookmarks opens on them, the pages are a tab away
		if ( thumbs && outline.length ) {
			this.addTabs();
			this.showTab( 'outline' );
		} else if ( thumbs ) {
			this.listBox.remove();
			this.listBox = null;
		}
	}

	fillOutline( items ) {
		const list = this.doc.createElement( 'ul' );
		list.className = 'aldv_outline';
		items.forEach( ( item ) => {
			const li = this.doc.createElement( 'li' );
			li.style.setProperty( '--aldv-level', Math.min( item.level || 0, MAX_LEVEL ) );
			const button = this.doc.createElement( 'button' );
			button.type = 'button';
			button.className = 'aldv_outline_item' + ( item.level ? '' : ' aldv_outline_top' );
			button.textContent = item.title;
			button.title = item.title;
			button.addEventListener( 'click', () => this.go( () => item.go() ) );
			li.append( button );
			list.append( li );
		} );
		if ( items.length ) {
			this.listBox.replaceChildren( list );
		} else {
			const empty = this.doc.createElement( 'p' );
			empty.className = 'aldv_side_empty';
			empty.textContent = this.text.empty;
			this.listBox.replaceChildren( empty );
		}
	}

	// Contents and Pages, the WAI-ARIA tabs pattern
	addTabs() {
		const tabs = this.doc.createElement( 'div' );
		tabs.className = 'aldv_side_tabs';
		tabs.setAttribute( 'role', 'tablist' );
		this.tabs = [ [ 'outline', this.text.outline, this.listBox ], [ 'pages', this.text.pages, this.thumbBox ] ].map( ( [ name, label, panel ] ) => {
			const tab = this.doc.createElement( 'button' );
			tab.type = 'button';
			tab.className = 'aldv_side_tab';
			tab.textContent = label;
			tab.dataset.tab = name;
			tab.setAttribute( 'role', 'tab' );
			panel.setAttribute( 'role', 'tabpanel' );
			panel.setAttribute( 'aria-label', label );
			tab.addEventListener( 'click', () => this.showTab( name ) );
			tabs.append( tab );
			return tab;
		} );
		tabs.addEventListener( 'keydown', ( event ) => {
			const index = this.tabs.indexOf( event.target );
			if ( index < 0 || ! [ 'ArrowLeft', 'ArrowRight' ].includes( event.key ) ) {
				return;
			}
			event.preventDefault();
			const next = this.tabs[ ( index + 1 ) % 2 ];
			next.focus();
			next.click();
		} );
		this.panel.prepend( tabs );
	}

	showTab( name ) {
		this.tab = name;
		this.tabs?.forEach( ( tab ) => {
			const on = tab.dataset.tab === name;
			tab.setAttribute( 'aria-selected', on ? 'true' : 'false' );
			tab.tabIndex = on ? 0 : -1;
		} );
		if ( this.listBox ) {
			this.listBox.hidden = 'outline' !== name;
		}
		if ( this.thumbBox ) {
			this.thumbBox.hidden = 'pages' !== name;
			if ( 'pages' === name ) {
				this.fillThumbs();
				// the tab opens on the page the reader is at
				this.showCurrent();
			}
		}
	}

	// a button for every page, drawn small when it comes near the panel's visible part
	fillThumbs() {
		const { thumbs } = this.contents;
		if ( this.thumbs.length || ! thumbs ) {
			return;
		}
		const part = this.doc.createDocumentFragment();
		for ( let i = 0; i < Math.min( thumbs.count, MAX_ITEMS * 2 ); i++ ) {
			const button = this.doc.createElement( 'button' );
			button.type = 'button';
			button.className = 'aldv_thumb';
			button.dataset.index = i;
			button.setAttribute( 'aria-label', goToPageText( i + 1 ) );
			const picture = this.doc.createElement( 'span' );
			picture.className = 'aldv_thumb_page';
			picture.style.aspectRatio = thumbs.ratio;
			const number = this.doc.createElement( 'span' );
			number.className = 'aldv_thumb_number';
			number.textContent = i + 1;
			number.setAttribute( 'aria-hidden', 'true' );
			button.append( picture, number );
			button.addEventListener( 'click', () => this.go( () => thumbs.go( i ) ) );
			this.thumbs.push( button );
			part.append( button );
		}
		this.thumbBox.append( part );
		this.observer = new this.win.IntersectionObserver( ( entries ) => entries.forEach( ( entry ) => {
			if ( entry.isIntersecting ) {
				this.drawThumb( Number( entry.target.dataset.index ) );
			}
		} ), { root: this.panel, rootMargin: NEAR } );
		this.thumbs.forEach( ( thumb ) => this.observer.observe( thumb ) );
	}

	drawThumb( index ) {
		if ( this.drawn.has( index ) ) {
			return;
		}
		this.drawn.add( index );
		const box = this.thumbs[ index ].firstChild;
		const width = Math.ceil( ( box.clientWidth || 160 ) * Math.min( this.win.devicePixelRatio || 1, 2 ) );
		this.queue = this.queue.then( async () => {
			if ( this.destroyed ) {
				return;
			}
			const canvas = await this.contents.thumbs.draw( index, width );
			if ( this.destroyed || ! canvas ) {
				return;
			}
			box.style.aspectRatio = canvas.width / canvas.height;
			box.replaceChildren( canvas );
		} ).catch( () => this.drawn.delete( index ) );
	}

	// a choice in the panel: the viewer goes there; on a narrow screen the panel closes, it covers the pages
	go( action ) {
		action();
		if ( this.over ) {
			this.toggle( false );
			this.toolbar.sideButton?.focus();
			this.toolbar.sideChanged?.();
		}
	}

	// the page the viewer shows (from toolbar.page()), marked in the Pages list and kept in view there
	current( n ) {
		this.page = n;
		this.showCurrent();
	}

	showCurrent() {
		if ( ! this.thumbs.length || ! this.page ) {
			return;
		}
		this.thumbs.forEach( ( thumb, i ) => ( i === this.page - 1 ? thumb.setAttribute( 'aria-current', 'page' ) : thumb.removeAttribute( 'aria-current' ) ) );
		const thumb = this.thumbs[ this.page - 1 ];
		if ( ! thumb || ! this.isOpen() || 'pages' !== this.tab ) {
			return;
		}
		// the panel's own scrolling only, the page stays where it is
		const panel = this.panel.getBoundingClientRect();
		const box = thumb.getBoundingClientRect();
		if ( box.top < panel.top || box.bottom > panel.bottom ) {
			this.panel.scrollTop += box.top - panel.top - ( ( panel.height - box.height ) / 2 );
		}
	}

	// where the panel sticks and how tall it may be; beside the pages, or over them when the block is narrow
	layout() {
		if ( ! this.isOpen() ) {
			return;
		}
		this.over = this.stage.clientWidth < NARROW;
		this.stage.classList.toggle( 'aldv_side_over', this.over );
		// Auto height: the page scrolls, not the stage (a fixed height, fullscreen and a lightbox scroll the stage)
		const scrolls = !! this.toolbar.viewer.config.fixed || this.toolbar.isFull();
		this.stage.classList.toggle( 'aldv_side_flow', ! scrolls );
		let top = 0;
		let room;
		if ( scrolls ) {
			room = this.stage.clientHeight;
		} else {
			// Auto height: below the sticky toolbar and the admin bar, as tall as the rest of the screen
			const card = this.root.querySelector( '.aldv_file' );
			const sticky = card && 'sticky' === this.win.getComputedStyle( card ).position;
			const bar = parseFloat( this.win.getComputedStyle( this.doc.documentElement ).getPropertyValue( '--wp-admin--admin-bar--height' ) ) || 0;
			top = ( sticky ? card.offsetHeight : 0 ) + bar;
			room = this.win.innerHeight - top;
		}
		this.stage.style.setProperty( '--aldv-side-top', top + 'px' );
		this.stage.style.setProperty( '--aldv-side-max', Math.max( 200, room - 32 ) + 'px' );
	}

	destroy() {
		this.destroyed = true;
		this.observer?.disconnect();
		this.offs.forEach( ( off ) => off() );
		this.stage.classList.remove( 'aldv_has_side', 'aldv_side_open', 'aldv_side_over', 'aldv_side_flow' );
		this.stage.style.removeProperty( '--aldv-side-top' );
		this.stage.style.removeProperty( '--aldv-side-max' );
	}
}
