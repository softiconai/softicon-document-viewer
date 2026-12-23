import { useEffect, useState } from '@wordpress/element';
import { __ } from '@wordpress/i18n';

// The optional Freemius opt-in has its own screen (vendor/fs-lite, fs-lite-optin.js), like SoftIcon Flipbook's.
// The dashboard shows only the message after it (notice()): thanks, the confirmation email to click, or Freemius
// could not be reached. It shows once: ?softicon_document_viewer_fs=… leaves the address so a reload does not
// bring it back, another tab or ✕ closes it; the "check your email" one stays until the email is confirmed.
export const OptInNotice = ( { notice, tab } ) => {
	const [ open, setOpen ] = useState( true );
	const [ firstTab ] = useState( tab );
	const once = 'warning' !== notice.type;
	useEffect( () => {
		if ( once && tab !== firstTab ) {
			setOpen( false );
		}
	}, [ once, tab, firstTab ] );
	useEffect( () => {
		const url = new window.URL( window.location.href );
		if ( url.searchParams.has( 'softicon_document_viewer_fs' ) ) {
			url.searchParams.delete( 'softicon_document_viewer_fs' );
			window.history.replaceState( window.history.state, '', url.toString() );
		}
	}, [] );
	if ( ! open ) {
		return null;
	}
	return <div className={ 'notice inline aldv-notice notice-' + notice.type + ( once ? ' is-dismissible' : '' ) } role="status">
		<p>{ notice.text }</p>
		{ once && <button type="button" className="notice-dismiss" onClick={ () => setOpen( false ) }>
			<span className="screen-reader-text">{ __( 'Dismiss this notice.', 'softicon-document-viewer' ) }</span>
		</button> }
	</div>;
};
