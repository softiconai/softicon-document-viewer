// The Document Library on the page: the search box, the menus (file type, and an add-on's own) and the sort menu
// change the list as the visitor types or picks, without reloading (the form still works without JavaScript,
// includes/class-library.php). The count above the list is a status region, so screen readers hear how many
// documents match.
import { _n, sprintf } from '@wordpress/i18n';

const countText = ( shown, total ) => {
	if ( shown === total ) {
		/* translators: %s: how many documents the library lists */
		return sprintf( _n( '%s document', '%s documents', shown, 'softicon-document-viewer' ), shown.toLocaleString() );
	}
	/* translators: 1: how many documents match, 2: how many the library lists */
	return sprintf( _n( '%1$s of %2$s document', '%1$s of %2$s documents', total, 'softicon-document-viewer' ), shown.toLocaleString(), total.toLocaleString() );
};

const ORDER = {
	date: ( a, b ) => b.date - a.date,
	'date-asc': ( a, b ) => a.date - b.date,
	title: ( a, b ) => a.title.localeCompare( b.title, undefined, { numeric: true } ),
	'title-desc': ( a, b ) => b.title.localeCompare( a.title, undefined, { numeric: true } ),
};

// the libraries on the page, for ids of their own
let libraries = 0;

const library = ( el ) => {
	const number = ++libraries;
	const list = el.querySelector( '.aldv_lib_items' );
	if ( ! list ) {
		return;
	}
	const items = [ ...list.children ].map( ( li ) => ( {
		li,
		title: li.dataset.title || '',
		date: Number( li.dataset.date ) || 0,
	} ) );

	// each card's View button names its document for screen readers ("View", "View"… alone says nothing)
	items.forEach( ( item, index ) => {
		const name = item.li.querySelector( '.aldv_file_name' );
		const button = item.li.querySelector( '.aldv_view' );
		if ( name && button ) {
			name.id = name.id || `aldv-lib-${ number }-doc-${ index }`;
			button.setAttribute( 'aria-describedby', name.id );
		}
	} );
	const form = el.querySelector( '.aldv_lib_tools' );
	if ( ! form ) {
		return;
	}
	const count = el.querySelector( '.aldv_lib_count' );
	const none = el.querySelector( '.aldv_lib_none' );
	const search = form.querySelector( '[name="aldv_q"]' );
	// each menu filters by the entries' data-<key>, a list of values with a space around each
	const menus = [ ...form.querySelectorAll( 'select[data-key]' ) ].filter( ( select ) => /^[a-z]+$/.test( select.dataset.key ) );
	const sort = form.querySelector( '[name="aldv_sort"]' );
	form.querySelector( '.aldv_lib_go' )?.setAttribute( 'hidden', '' );

	let last = '';
	const apply = () => {
		const query = ( search?.value || '' ).trim().toLowerCase();
		const picked = menus.filter( ( select ) => select.value ).map( ( select ) => [ select.dataset.key, ' ' + select.value + ' ' ] );
		const order = ORDER[ sort?.value ] || null;
		let shown = 0;
		items.forEach( ( item ) => {
			const match = ( ! query || item.title.includes( query ) ) && picked.every( ( [ key, value ] ) => ( item.li.dataset[ key ] || '' ).includes( value ) );
			item.li.hidden = ! match;
			shown += match ? 1 : 0;
		} );
		if ( order ) {
			// moved, not drawn again: an open viewer keeps its place
			[ ...items ].sort( order ).forEach( ( item ) => list.append( item.li ) );
		}
		if ( none ) {
			none.hidden = shown > 0;
		}
		// the status region speaks only when the number changes
		const text = countText( shown, items.length );
		if ( count && text !== last ) {
			count.textContent = text;
			last = text;
		}
	};

	let timer;
	search?.addEventListener( 'input', () => {
		clearTimeout( timer );
		timer = setTimeout( apply, 200 );
	} );
	menus.forEach( ( select ) => select.addEventListener( 'change', apply ) );
	sort?.addEventListener( 'change', apply );
	form.addEventListener( 'submit', ( event ) => {
		event.preventDefault();
		apply();
	} );
	last = count?.textContent.trim() || '';
};

const boot = () => document.querySelectorAll( '.aldv_library' ).forEach( ( el ) => {
	if ( ! el.aldvLibrary ) {
		el.aldvLibrary = true;
		library( el );
	}
} );

if ( 'loading' === document.readyState ) {
	document.addEventListener( 'DOMContentLoaded', boot );
} else {
	boot();
}
