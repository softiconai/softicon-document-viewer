import { useState } from '@wordpress/element';

// The Freemius opt-in card (vendor/fs-lite, card()): Allow & Continue asks this site to send the opt-in to Freemius.
// If the host cannot reach Freemius, the browser posts the same fields to wp.freemius.com itself and Freemius sends
// it back to this page. Skip is a plain form to admin-post.php. The look comes from vendor/fs-lite/assets/fs-lite.css.
const sendFromBrowser = ( { action, fields } ) => {
	const form = document.createElement( 'form' );
	form.method = 'post';
	form.action = action;
	Object.entries( fields ).forEach( ( [ name, value ] ) => {
		const input = document.createElement( 'input' );
		input.type = 'hidden';
		input.name = name;
		if ( 'boolean' === typeof value ) {
			input.value = value ? '1' : '0';
		} else {
			input.value = String( value ?? '' );
		}
		form.append( input );
	} );
	document.body.append( form );
	form.submit();
};

export const OptIn = ( { card } ) => {
	const [ busy, setBusy ] = useState( false );
	const [ error, setError ] = useState( '' );
	const allow = () => {
		setBusy( true );
		setError( '' );
		window.fetch( card.ajax, {
			method: 'POST',
			credentials: 'same-origin',
			body: new window.URLSearchParams( { action: card.allow.action, _ajax_nonce: card.allow.nonce } ),
		} )
			.then( ( response ) => response.json() )
			.then( ( result ) => {
				if ( result.success && result.data.browser ) {
					sendFromBrowser( result.data.browser );
				} else if ( result.success ) {
					window.location.href = result.data.next;
				} else {
					throw new Error();
				}
			} )
			.catch( () => {
				setBusy( false );
				setError( card.allow.error );
			} );
	};

	return <section className="aldv-fs-optin">
		{ card.icon && <img src={ card.icon } alt="" width="56" height="56" /> }
		<div className="aldv-fs-optin-body">
			<h2>{ card.title }</h2>
			<p>{ card.text }</p>
			<details>
				<summary>{ card.shared }</summary>
				<ul>
					{ card.permissions.map( ( item ) => <li key={ item.icon }>
						<span className={ 'dashicons dashicons-' + item.icon } aria-hidden="true" />
						<strong>{ item.title }</strong> { item.text }
					</li> ) }
				</ul>
				<p>{ card.note } <a href={ card.privacy.url } target="_blank" rel="noopener noreferrer">{ card.privacy.label }</a></p>
			</details>
			{ error && <p className="aldv-fs-optin-error" role="alert">{ error }</p> }
			<div className="aldv-fs-optin-actions">
				<button type="button" className="button button-primary button-hero aldv-fs-optin-allow" disabled={ busy } aria-busy={ busy || undefined } onClick={ allow }>
					{ busy ? card.allow.busy : card.allow.label }
				</button>
				{ card.skip && <form method="post" action={ card.form }>
					<input type="hidden" name="action" value={ card.skip.action } />
					<input type="hidden" name="_wpnonce" value={ card.skip.nonce } />
					<button type="submit" className="button-link">{ card.skip.label }</button>
				</form> }
			</div>
		</div>
	</section>;
};

// the message after an opt-in: thanks, the confirmation email to click, or Freemius could not be reached
export const OptInNotice = ( { notice } ) => <div className={ 'notice inline aldv-notice notice-' + notice.type } role="status">
	<p>{ notice.text }</p>
</div>;
