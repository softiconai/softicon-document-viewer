import { __, sprintf } from '@wordpress/i18n';
import { InspectorControls, MediaUpload, MediaUploadCheck, useBlockProps } from '@wordpress/block-editor';
import { Button, Disabled, RangeControl, SelectControl, TabPanel, TextControl } from '@wordpress/components';
import { useSelect } from '@wordpress/data';
import { applyFilters } from '@wordpress/hooks';
import ServerSideRender from '@wordpress/server-side-render';
import { SVG, Path } from '@wordpress/primitives';
import { Panel, PanelGroup, ToggleRow } from '../vendor/softicon-tools/components/Panels';
import { mimeTypes, tabs } from '../utils/options';
import { editorInfo, ProPanel } from '../Components/Backend/ProNotice';

export const icon = <SVG viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
	<Path d="M4 3h7l2 2h7a1 1 0 0 1 1 1v13a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V4a1 1 0 0 1 1-1zm1 2v14h14V7h-6.8l-2-2zm2 5h10v1.5H7zm0 3.5h10V15H7zm0 3.5h6v1.5H7z" />
</SVG>;

const sorts = [
	{ value: 'date', label: __( 'Newest first', 'softicon-document-viewer' ) },
	{ value: 'date-asc', label: __( 'Oldest first', 'softicon-document-viewer' ) },
	{ value: 'title', label: __( 'Title, A to Z', 'softicon-document-viewer' ) },
	{ value: 'title-desc', label: __( 'Title, Z to A', 'softicon-document-viewer' ) },
];

// the same list as a shortcode, for the Classic Editor and page builders (Library::shortcode()); an add-on adds its
// own parts (aldv.library.shortcode)
const shortcodeOf = ( attributes ) => {
	const { documents, files, layout, columns, sort, showSearch, showType, showSort, showMeta, showDownload, limit, buttonText } = attributes;
	const parts = [];
	if ( files.length ) {
		parts.push( `files="${ files.join( ',' ) }"` );
	}
	if ( ! documents ) {
		parts.push( 'documents="no"' );
	}
	if ( 'grid' !== layout ) {
		parts.push( `layout="${ layout }"` );
	} else if ( 3 !== columns ) {
		parts.push( `columns="${ columns }"` );
	}
	if ( 'date' !== sort ) {
		parts.push( `sort="${ sort }"` );
	}
	[ [ showSearch, 'search' ], [ showType, 'type_menu' ], [ showSort, 'sort_menu' ], [ showMeta, 'meta' ], [ showDownload, 'download' ] ]
		.forEach( ( [ on, key ] ) => ! on && parts.push( `${ key }="no"` ) );
	if ( 50 !== limit ) {
		parts.push( `limit="${ limit }"` );
	}
	if ( buttonText ) {
		parts.push( `button="${ buttonText.replace( /["\]\[]/g, '' ) }"` );
	}
	const all = applyFilters( 'aldv.library.shortcode', parts, attributes );
	return '[softicon_document_library' + ( all.length ? ' ' + all.join( ' ' ) : '' ) + ']';
};

const Settings = ( { attributes, setAttributes } ) => {
	const { documents, files, layout, columns, sort, showSearch, showType, showSort, showMeta, showDownload, limit, buttonText } = attributes;
	const set = ( key ) => ( val ) => setAttributes( { [ key ]: val } );
	const media = useSelect( ( select ) => files.map( ( id ) => select( 'core' ).getMedia( id, { context: 'view' } ) ), [ files ] );

	return <InspectorControls>
		<TabPanel className="siSettings" tabs={ tabs.slice( 0, 1 ) }>
			{ () => <PanelGroup initial="documents">
				<Panel id="documents" title={ __( 'Documents', 'softicon-document-viewer' ) }>
					<ToggleRow
						label={ __( 'Documents from All Documents', 'softicon-document-viewer' ) }
						tip={ __( 'The published documents under Document Viewer → All Documents, each with its own viewer settings.', 'softicon-document-viewer' ) }
						checked={ documents }
						onChange={ set( 'documents' ) }
					/>
				</Panel>

				{ /* in SoftIcon Document Viewer Pro; with Pro active its own panel takes this place (aldv.library.inspector) */ }
				<ProPanel
					id="categories"
					title={ __( 'Categories', 'softicon-document-viewer' ) }
					text={ __( 'Sort your documents into categories, list only some of them here, and give visitors a category menu.', 'softicon-document-viewer' ) }
				/>
				{ applyFilters( 'aldv.library.inspector', null, { attributes, setAttributes, Panel, ToggleRow } ) }

				<Panel id="files" title={ __( 'Media Library files', 'softicon-document-viewer' ) }>
					<p className="aldvHelp">{ __( 'Files added to the list as they are, with the Download button below.', 'softicon-document-viewer' ) }</p>
					{ files.length > 0 && <ul className="aldvLibFiles">
						{ files.map( ( id, index ) => <li key={ id }>
							<span>{ media[ index ]?.title?.rendered || media[ index ]?.source_url?.split( '/' ).pop() || '#' + id }</span>
							<Button size="small" variant="link" isDestructive onClick={ () => setAttributes( { files: files.filter( ( file ) => file !== id ) } ) }>
								{ __( 'Remove', 'softicon-document-viewer' ) }
							</Button>
						</li> ) }
					</ul> }
					<MediaUploadCheck>
						<MediaUpload
							allowedTypes={ mimeTypes }
							multiple
							value={ files }
							onSelect={ ( picked ) => setAttributes( { files: [ ...new Set( [ ...files, ...picked.map( ( file ) => file.id ) ] ) ] } ) }
							render={ ( { open } ) => <Button variant="secondary" onClick={ open }>{ __( 'Add files', 'softicon-document-viewer' ) }</Button> }
						/>
					</MediaUploadCheck>
					<ToggleRow label={ __( 'Download button', 'softicon-document-viewer' ) } checked={ showDownload } onChange={ set( 'showDownload' ) } />
				</Panel>

				<Panel id="layout" title={ __( 'Layout', 'softicon-document-viewer' ) }>
					<SelectControl
						label={ __( 'Show as', 'softicon-document-viewer' ) }
						value={ layout }
						options={ [ { value: 'grid', label: __( 'Grid', 'softicon-document-viewer' ) }, { value: 'list', label: __( 'List', 'softicon-document-viewer' ) } ] }
						onChange={ set( 'layout' ) }
						__nextHasNoMarginBottom
						__next40pxDefaultSize
					/>
					{ 'grid' === layout && <RangeControl label={ __( 'Columns', 'softicon-document-viewer' ) } value={ columns } min={ 1 } max={ 4 } onChange={ ( val ) => setAttributes( { columns: val || 3 } ) } __nextHasNoMarginBottom __next40pxDefaultSize /> }
					<SelectControl label={ __( 'Order', 'softicon-document-viewer' ) } value={ sort } options={ sorts } onChange={ set( 'sort' ) } __nextHasNoMarginBottom __next40pxDefaultSize />
					<RangeControl label={ __( 'Most documents', 'softicon-document-viewer' ) } value={ limit } min={ 1 } max={ 500 } onChange={ ( val ) => setAttributes( { limit: val || 50 } ) } __nextHasNoMarginBottom __next40pxDefaultSize />
					<TextControl
						label={ __( 'Button text', 'softicon-document-viewer' ) }
						value={ buttonText }
						placeholder={ __( 'View', 'softicon-document-viewer' ) }
						maxLength={ 60 }
						onChange={ set( 'buttonText' ) }
						className="aldvField"
						__nextHasNoMarginBottom
						__next40pxDefaultSize
					/>
					<ToggleRow label={ editorInfo.pro ? __( 'Category and date', 'softicon-document-viewer' ) : __( 'Date', 'softicon-document-viewer' ) } checked={ showMeta } onChange={ set( 'showMeta' ) } />
				</Panel>

				<Panel id="tools" title={ __( 'Search and sort', 'softicon-document-viewer' ) }>
					<ToggleRow label={ __( 'Search box', 'softicon-document-viewer' ) } tip={ __( 'Finds documents by their title as visitors type.', 'softicon-document-viewer' ) } checked={ showSearch } onChange={ set( 'showSearch' ) } />
					<ToggleRow label={ __( 'File type menu', 'softicon-document-viewer' ) } tip={ __( 'PDF, Word, Excel or PowerPoint; shown when the list has more than one type.', 'softicon-document-viewer' ) } checked={ showType } onChange={ set( 'showType' ) } />
					<ToggleRow label={ __( 'Sort menu', 'softicon-document-viewer' ) } checked={ showSort } onChange={ set( 'showSort' ) } />
				</Panel>

				<Panel id="shortcode" title={ __( 'Shortcode', 'softicon-document-viewer' ) }>
					<p className="aldvHelp">{ __( 'The same list in the Classic Editor or a page builder:', 'softicon-document-viewer' ) }</p>
					<code className="aldvLibCode">{ shortcodeOf( attributes ) }</code>
				</Panel>
			</PanelGroup> }
		</TabPanel>
	</InspectorControls>;
};

// the list in the editor does not open documents
const hint = ( button ) => sprintf(
	/* translators: %s: the text of the button that opens a document */
	__( 'On the page, %s opens a document in the viewer.', 'softicon-document-viewer' ),
	button || __( 'View', 'softicon-document-viewer' )
);

const Edit = ( { attributes, setAttributes } ) => {
	const blockProps = useBlockProps();
	return <div { ...blockProps }>
		<Settings { ...{ attributes, setAttributes } } />
		{ /* the list as the page draws it; a click opens a document on the page, not here */ }
		<Disabled>
			<ServerSideRender block="softicon/document-library" attributes={ attributes } EmptyResponsePlaceholder={ () => <p>{ __( 'No documents yet.', 'softicon-document-viewer' ) }</p> } />
		</Disabled>
		<p className="aldvLibHint">{ hint( attributes.buttonText ) }</p>
	</div>;
};

export default Edit;
