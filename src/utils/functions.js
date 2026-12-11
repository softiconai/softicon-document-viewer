import { decodeEntities } from '@wordpress/html-entities';
import { fileTypes } from './options';
import { parseRange } from '../viewer/range';

// lower-case extension of a url, without a query string or hash
export const extOf = ( url ) => {
	const path = ( url || '' ).split( /[?#]/ )[ 0 ];
	const dot = path.lastIndexOf( '.' );
	return dot > path.lastIndexOf( '/' ) ? path.slice( dot + 1 ).toLowerCase() : '';
};

const baseName = ( url ) => {
	const name = ( url || '' ).split( /[?#]/ )[ 0 ].split( '/' ).pop();
	try {
		return decodeURIComponent( name );
	} catch {
		return name;
	}
};

// the file the block shows, the way render.php works it out; null for a missing or unsupported file
export const fileInfo = ( { fileUrl, fileName } ) => {
	const ext = extOf( fileUrl );
	const type = fileTypes[ ext ];
	if ( ! fileUrl || ! type ) {
		return null;
	}
	// tags out, like wp_strip_all_tags() in Block::file()
	const name = ( fileName || '' ).replace( /<[^>]*>/g, '' ).trim();
	return { url: fileUrl, ext, viewer: type.viewer, label: type.label, name: name || baseName( fileUrl ) };
};

// a media library item or a fresh upload
export const fromMedia = ( media ) => ( {
	fileId: media.id || 0,
	fileUrl: media.url || media.source_url || '',
	fileName: media.title?.raw || media.title || '',
	// a sheet name from the previous file means nothing in this one
	firstSheet: '',
} );

// a pasted link, its name comes from the address
export const fromUrl = ( url ) => ( { fileId: 0, fileUrl: url, fileName: '', firstSheet: '' } );

// Open at page, checked like Block::config(): a whole number from 1 to 2000
export const startPageOf = ( value ) => Math.min( 2000, Math.max( 1, Math.floor( Math.abs( Number( value ) ) ) || 1 ) );

// what the viewer gets, the way Block::config() builds it for the page
// a fixed height for the viewer, checked like Block::height() does; '' is Auto
export const heightOf = ( value ) => {
	const height = 'string' === typeof value ? value.trim() : '';
	return /^\d{1,4}(\.\d{1,2})?(px|vh|em|rem)$/.test( height ) && parseFloat( height ) > 0 ? height : '';
};

const PAGED = [ 'pdf', 'pptx' ];

export const toConfig = ( file, { showDownload, showFullscreen, showZoom, showSearch, showContents, showPrint, showPageLink, startPage, maxHeight, headerRow, firstSheet, cellRange } ) => ( {
	viewer: file.viewer,
	ext: file.ext,
	url: file.url,
	name: file.name,
	download: showDownload,
	fullscreen: showFullscreen,
	zoom: showZoom,
	search: showSearch,
	fixed: '' !== heightOf( maxHeight ),
	...( [ 'pdf', 'docx' ].includes( file.viewer ) ? { contents: !! showContents } : {} ),
	...( 'pptx' !== file.viewer ? { print: !! showPrint } : {} ),
	...( PAGED.includes( file.viewer ) ? { pagelink: !! showPageLink } : {} ),
	...( PAGED.includes( file.viewer ) && startPageOf( startPage ) > 1 ? { start: startPageOf( startPage ) } : {} ),
	// a saved & comes back as &amp; for users without unfiltered_html
	...( 'sheet' === file.viewer ? { header: headerRow, sheet: decodeEntities( firstSheet || '' ) } : {} ),
	// Cells to show, only when it is a range the viewer can read
	...( 'sheet' === file.viewer && parseRange( cellRange ) ? { range: cellRange } : {} ),
} );

// the lightbox button's text, cleaned like Block::config() does; '' means the default (View)
export const buttonTextOf = ( text ) => decodeEntities( ( text || '' ).replace( /<[^>]*>/g, '' ) ).slice( 0, 60 ).trim();

// hex, rgb(a), hsl(a) or a preset var(), checked like Block::color(); anything else (a url() would load
// something from another site in the editor) is dropped
export const colorOf = ( value ) => {
	const color = 'string' === typeof value ? value.trim() : '';
	return /^(#[0-9a-f]{3,8}|(rgb|hsl)a?\([0-9.,%\s/]+\)|var\(--[a-z0-9-]+\))$/i.test( color ) ? color : undefined;
};

export const cssVars = ( { bgColor, borderColor, toolbarBg, toolbarColor, headBg, headColor, maxHeight } ) => ( {
	'--aldv-bg': colorOf( bgColor ),
	'--aldv-border': colorOf( borderColor ),
	'--aldv-toolbar-bg': colorOf( toolbarBg ),
	'--aldv-toolbar-color': colorOf( toolbarColor ),
	'--aldv-head-bg': colorOf( headBg ),
	'--aldv-head-color': colorOf( headColor ),
	'--aldv-height': heightOf( maxHeight ) || undefined,
} );
