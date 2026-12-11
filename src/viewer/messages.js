import { __, sprintf } from '@wordpress/i18n';

// Every text a viewer shows lives here. WordPress loads translations only for view.js and index.js,
// not for the lazy chunks, so both import this file and webpack leaves it out of the chunks.

export const pageLabel = ( page, total ) => sprintf(
	/* translators: 1: page number, 2: number of pages */
	__( 'Page %1$d of %2$d', 'softicon-document-viewer' ),
	page,
	total
);

// a link inside a PDF to another of its pages
export const goToPageText = ( page ) => sprintf(
	/* translators: %d: page number */
	__( 'Go to page %d', 'softicon-document-viewer' ),
	page
);

// the toolbar
export const toolbarText = () => ( {
	zoomIn: __( 'Zoom in', 'softicon-document-viewer' ),
	zoomOut: __( 'Zoom out', 'softicon-document-viewer' ),
	zoomReset: ( level ) => sprintf(
		/* translators: 1: the zoom level now, like 150% */
		__( 'Zoom %1$s, back to 100%%', 'softicon-document-viewer' ),
		level
	),
	fullscreen: __( 'Fullscreen', 'softicon-document-viewer' ),
	exitFullscreen: __( 'Exit fullscreen', 'softicon-document-viewer' ),
	page: pageLabel,
	contents: __( 'Contents', 'softicon-document-viewer' ),
	print: __( 'Print', 'softicon-document-viewer' ),
	printing: __( 'Getting the pages ready to print…', 'softicon-document-viewer' ),
	pageLink: ( page ) => sprintf(
		/* translators: %d: page number */
		__( 'Copy a link to page %d', 'softicon-document-viewer' ),
		page
	),
	linkCopied: __( 'Link copied', 'softicon-document-viewer' ),
} );

// the contents panel beside the pages (PDF bookmarks and pages, Word headings)
export const sideText = () => ( {
	label: __( 'Contents of the document', 'softicon-document-viewer' ),
	outline: __( 'Contents', 'softicon-document-viewer' ),
	pages: __( 'Pages', 'softicon-document-viewer' ),
	empty: __( 'This file has no contents list.', 'softicon-document-viewer' ),
} );

// the search bar (PDF, Word and PowerPoint)
export const findText = () => ( {
	search: __( 'Search', 'softicon-document-viewer' ),
	label: __( 'Search in the document', 'softicon-document-viewer' ),
	prev: __( 'Previous result', 'softicon-document-viewer' ),
	next: __( 'Next result', 'softicon-document-viewer' ),
	close: __( 'Close search', 'softicon-document-viewer' ),
	searching: __( 'Searching…', 'softicon-document-viewer' ),
	none: __( 'No results', 'softicon-document-viewer' ),
	count: ( n, total ) => sprintf(
		/* translators: 1: the result shown, 2: all results, like 1,000+ */
		__( '%1$s of %2$s', 'softicon-document-viewer' ),
		n,
		total
	),
} );

// the lightbox's buttons; open is also the editor's placeholder for Button text
export const lightboxText = () => ( {
	open: __( 'View', 'softicon-document-viewer' ),
	close: __( 'Close', 'softicon-document-viewer' ),
} );

// spreadsheets
export const sheetsLabel = () => __( 'Sheets', 'softicon-document-viewer' );
export const emptySheetText = () => __( 'This sheet is empty.', 'softicon-document-viewer' );
export const emptyRangeText = () => __( 'These cells are empty.', 'softicon-document-viewer' );
export const moreRowsLabel = ( shown, total ) => sprintf(
	/* translators: 1: rows shown so far, 2: all rows */
	__( 'Show more rows (%1$s of %2$s shown)', 'softicon-document-viewer' ),
	shown.toLocaleString(),
	total.toLocaleString()
);
export const rowsCutText = ( shown, total ) => sprintf(
	/* translators: 1: rows the viewer shows, 2: all rows in the sheet */
	__( 'Only the first %1$s of %2$s rows are shown here. Download the file to see all of them.', 'softicon-document-viewer' ),
	shown.toLocaleString(),
	total.toLocaleString()
);

export const colsCutText = ( shown, total ) => sprintf(
	/* translators: 1: columns the viewer shows, 2: all columns in the sheet */
	__( 'Only the first %1$s of %2$s columns are shown here.', 'softicon-document-viewer' ),
	shown.toLocaleString(),
	total.toLocaleString()
);

// why a file could not be shown: a viewer sets error.aldvReason when it knows,
// otherwise a file on another site most likely has no CORS header
export const reasonOf = ( error, url, win ) => {
	if ( error?.aldvReason ) {
		return error.aldvReason;
	}
	try {
		if ( 'ChunkLoadError' !== error?.name && new URL( url, win.location.href ).origin !== win.location.origin ) {
			return 'cors';
		}
	} catch ( e ) {
		// not a url, fall through
	}
	return 'failed';
};

// the message for visitors, or for the editor with what to do about it
export const errorText = ( reason, editor = false ) => {
	switch ( reason ) {
		case 'missing':
			return editor
				? __( 'The file was not found. Check the link, or pick the file again.', 'softicon-document-viewer' )
				: __( 'The file was not found.', 'softicon-document-viewer' );
		case 'password':
			return editor
				? __( 'This file has a password, so it cannot be shown here. Save it without a password, or leave the Download button on so visitors can open it.', 'softicon-document-viewer' )
				: __( 'This file has a password, so it cannot be shown here.', 'softicon-document-viewer' );
		case 'invalid':
			return editor
				? __( 'This file looks damaged, so it cannot be shown here. Open it on your computer and save it again.', 'softicon-document-viewer' )
				: __( 'This file looks damaged, so it cannot be shown here.', 'softicon-document-viewer' );
		case 'large':
			return editor
				? __( 'This file is over 50 MB, too large to open in a browser. Make it smaller, or leave the Download button on so visitors can open it.', 'softicon-document-viewer' )
				: __( 'This file is too large to show here.', 'softicon-document-viewer' );
		case 'cors':
			return editor
				? __( 'This file is on another website that does not allow it to be shown here. Upload the file to your Media Library instead.', 'softicon-document-viewer' )
				: __( 'This file is on another website that does not allow it to be shown here.', 'softicon-document-viewer' );
		default:
			return editor
				? __( 'This file could not be shown. Try picking it again.', 'softicon-document-viewer' )
				: __( 'This file could not be shown here.', 'softicon-document-viewer' );
	}
};
