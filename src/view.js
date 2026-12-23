import './public-path';
import { viewers } from './viewer/viewers';
import { errorText, reasonOf } from './viewer/messages';
import lightbox from './viewer/lightbox';
import { listen, opened as counted } from './stats';

const SELECTOR = '.aldv_viewer';
// the viewers with pages or slides, which a link can open at a page
const PAGED = [ 'pdf', 'pptx' ];

// the viewer could not open the file: the file card with its download link stays, with the reason under it
const fail = ( el, config, error ) => {
	el.aldv?.destroy();
	el.aldv = null;
	// a lightbox's loading spinner
	el.querySelector( '.aldv_stage' )?.replaceChildren();
	const message = document.createElement( 'p' );
	message.className = 'aldv_message';
	message.setAttribute( 'role', 'status' );
	message.textContent = errorText( reasonOf( error, config.url, window ) );
	el.querySelector( '.aldv_file' )?.after( message );
	// eslint-disable-next-line no-console
	console.error( 'SoftIcon Document Viewer:', error );
};

// the block's settings and its viewer's loader, or null
const read = ( el ) => {
	let config;
	try {
		config = JSON.parse( el.dataset.aldv || '{}' );
	} catch ( e ) {
		return null;
	}
	// only the plugin's own viewers, and only web addresses: post content can hold a hand-written data-aldv
	const load = Object.prototype.hasOwnProperty.call( viewers, config.viewer ) && viewers[ config.viewer ];
	if ( ! load ) {
		return null;
	}
	// a protected file has no address in the page, only a ticket SoftIcon Document Viewer Pro trades for one (src/pro/view.js)
	if ( ! config.url && 'string' === typeof config.ticket && window.aldvPro ) {
		return { config, load };
	}
	try {
		if ( ! [ 'http:', 'https:' ].includes( new URL( config.url, window.location.href ).protocol ) ) {
			return null;
		}
	} catch ( e ) {
		return null;
	}
	return { config, load };
};

const mount = async ( el, config, load ) => {
	// once: a link to a page can open a viewer before it comes near the screen
	if ( el.aldvMounted ) {
		return;
	}
	el.aldvMounted = true;
	try {
		// SoftIcon Document Viewer Pro: the protected file's address and the visitor's name for the watermark first,
		// then its protection and watermark on the open viewer (src/pro/view.js)
		const pro = window.aldvPro;
		const opened = pro ? await pro.open( el, config ) : config;
		const { default: Viewer } = await load();
		el.aldv = new Viewer( el, opened );
		await el.aldv.init();
		// an open for Statistics (src/stats.js)
		counted( el, opened );
		pro?.ready( el, el.aldv, opened );
	} catch ( error ) {
		fail( el, config, error );
	}
};

const whenNear = ( elements, callback ) => {
	if ( ! ( 'IntersectionObserver' in window ) ) {
		elements.forEach( callback );
		return;
	}
	const observer = new IntersectionObserver( ( entries ) => entries.forEach( ( entry ) => {
		if ( entry.isIntersecting ) {
			observer.unobserve( entry.target );
			callback( entry.target );
		}
	} ), { rootMargin: '300px 0px' } );
	elements.forEach( ( el ) => observer.observe( el ) );
};

// A link to a page of a document: #page=12 for the first PDF or PowerPoint file on the page, #page=12&doc=2
// for the second one (the toolbar's link button makes these). The page number, the document's number, or null.
const linkTarget = () => {
	const params = new URLSearchParams( window.location.hash.slice( 1 ) );
	const page = parseInt( params.get( 'page' ), 10 );
	return page > 0 ? { page: Math.min( page, 100000 ), doc: params.get( 'doc' ) || '1' } : null;
};

// the documents with pages, by their number on the page
const paged = new Map();
let pagedCount = 0;

// opens a document at a page: its lightbox, or the viewer at once (not when it comes near the screen);
// a viewer already open goes to the page
const openAt = ( el, page ) => {
	const { config, load } = el.aldvFound;
	const box = el.querySelector( '.aldv_box .aldv_viewer' );
	const viewer = config.lightbox ? box?.aldv : el.aldv;
	if ( config.lightbox ) {
		// the lightbox opens the viewer with this config on its first click
		config.goto = page;
		el.querySelector( '.aldv_view' )?.click();
	}
	if ( viewer?.jump ) {
		viewer.jump( page - 1 );
	} else if ( ! config.lightbox ) {
		el.scrollIntoView( { block: 'start' } );
		mount( el, { ...config, goto: page }, load );
	}
};

const followLink = () => {
	const target = linkTarget();
	const el = target && paged.get( target.doc );
	if ( el?.isConnected ) {
		openAt( el, target.page );
	}
};

// each element once, a later boot only picks up the new ones; a lightbox gets its button now,
// a viewer on the page opens when it comes near the screen
const boot = () => {
	const near = new Map();
	document.querySelectorAll( SELECTOR ).forEach( ( el ) => {
		if ( el.aldvSeen ) {
			return;
		}
		el.aldvSeen = true;
		const found = read( el );
		if ( ! found ) {
			return;
		}
		el.aldvFound = found;
		if ( PAGED.includes( found.config.viewer ) ) {
			found.config.link = String( ++pagedCount );
			paged.set( found.config.link, el );
		}
		if ( ! ( found.config.lightbox && lightbox( el, found.config, found.load, mount ) ) ) {
			near.set( el, found );
		}
	} );
	// a link to a page opened this page: that document first
	const target = linkTarget();
	const linked = target && paged.get( target.doc );
	if ( linked && ( near.has( linked ) || linked.aldvFound.config.lightbox ) && ! linked.aldvMounted && ! linked.aldvLinked ) {
		linked.aldvLinked = true;
		openAt( linked, target.page );
	}
	whenNear( [ ...near.keys() ], ( el ) => mount( el, near.get( el ).config, near.get( el ).load ) );
};

// a link to a page of a document on this same page
window.addEventListener( 'hashchange', followLink );

// downloads for Statistics
listen();

if ( 'loading' === document.readyState ) {
	document.addEventListener( 'DOMContentLoaded', boot );
} else {
	boot();
}

// for documents added to the page later, e.g. in a popup or by a page builder; a burst of them boots once
let queued = false;
const bootSoon = () => {
	if ( ! queued ) {
		queued = true;
		requestAnimationFrame( () => {
			queued = false;
			boot();
		} );
	}
};
document.addEventListener( 'aldv:boot', bootSoon );

// Elementor's editor preview draws a widget again after each change, such as a Shortcode widget with a document
const elementor = () => window.elementorFrontend?.hooks?.addAction( 'frontend/element_ready/global', bootSoon );
if ( window.elementorFrontend?.hooks ) {
	elementor();
} else {
	window.jQuery?.( window ).on( 'elementor/frontend/init', elementor );
}
