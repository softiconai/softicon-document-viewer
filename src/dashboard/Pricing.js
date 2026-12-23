// the Pricing and Free vs Pro tabs (from SoftIcon Flipbook's); the plans and prices come from Freemius, what Free
// and Pro have from includes/class-dashboard.php
import { createInterpolateElement, useState } from '@wordpress/element';
import { __, _n, sprintf } from '@wordpress/i18n';
import { Checkout } from '@freemius/checkout';
import { useApi } from './api';
import Status from './Status';

const symbols = { usd: '$', eur: '€', gbp: '£', aud: 'A$', cad: 'C$' };

// where people write for help, a refund or anything else
const SUPPORT = 'support@softiconai.com';
// eslint-disable-next-line jsx-a11y/anchor-has-content -- createInterpolateElement() puts the address in it
const mail = <a href={ 'mailto:' + SUPPORT } />;

const refundText = ( days ) => days > 0
	? sprintf(
		/* translators: %d: number of days */
		__( 'If Pro is not right for you, tell us within %d days and you get all your money back, no questions asked.', 'softicon-document-viewer' ),
		days
	)
	: __( 'If Pro is not right for you, tell us and we will make it right.', 'softicon-document-viewer' );

const helpText = () => sprintf(
	/* translators: %s: email address */
	__( 'Any problem or question? Email us at %s, a real person from our team will help you.', 'softicon-document-viewer' ),
	'<a>' + SUPPORT + '</a>'
);

const daysText = ( days ) => sprintf(
	/* translators: %d: number of days */
	__( '%d-day money-back guarantee', 'softicon-document-viewer' ),
	days
);

const questionsText = () => sprintf(
	/* translators: %s: email address */
	__( 'Questions? %s', 'softicon-document-viewer' ),
	'<a>' + SUPPORT + '</a>'
);

// buying without risk: the money-back days set in Freemius, a person to write to, and why we care
const Guarantee = ( { days } ) => <div className="aldv-card aldv-guarantee">
	<span className="dashicons dashicons-shield" aria-hidden="true" />
	<div>
		<h3>{ __( 'Try Pro without risk', 'softicon-document-viewer' ) }</h3>
		<p>{ refundText( days ) }</p>
		<p>{ createInterpolateElement( helpText(), { a: mail } ) }</p>
		<p className="aldv-guarantee-why">{ __( 'We build SoftIcon Document Viewer for the people who use it, and your satisfaction comes first.', 'softicon-document-viewer' ) }</p>
	</div>
</div>;

// the short version under a Get Pro button
const MoneyBack = ( { days } ) => <p className="aldv-note aldv-promise">
	<span className="dashicons dashicons-shield" aria-hidden="true" />
	{ days > 0 && daysText( days ) + ' · ' }
	{ createInterpolateElement( questionsText(), { a: mail } ) }
</p>;

const cycles = () => ( {
	lifetime: __( 'one-time', 'softicon-document-viewer' ),
	annual: __( 'per year', 'softicon-document-viewer' ),
	monthly: __( 'per month', 'softicon-document-viewer' ),
} );

const amount = ( number ) => number.toLocaleString( undefined, { minimumFractionDigits: Number.isInteger( number ) ? 0 : 2, maximumFractionDigits: 2 } );
const symbol = ( price ) => symbols[ price.currency ] || price.currency.toUpperCase() + ' ';

const Price = ( { price } ) => <p className="aldv-price">
	<sup>{ symbol( price ) }</sup>
	{ amount( price.price ) }
	<span>{ cycles()[ price.cycle ] }</span>
</p>;

const sites = ( licenses ) => {
	if ( 'unlimited' === licenses ) {
		return __( 'Unlimited websites', 'softicon-document-viewer' );
	}
	/* translators: %d: number of websites */
	return sprintf( _n( '%d website', '%d websites', licenses, 'softicon-document-viewer' ), licenses );
};

// a click that should open the checkout here, not the link in a new tab
const plainClick = ( event ) => ! ( event.metaKey || event.ctrlKey || event.shiftKey || 0 !== event.button );

// Get Pro opens the Freemius checkout in a popup; the link opens it in a new tab if that fails
const ProButton = ( { checkout, plan, price, className } ) => {
	const href = `${ checkout.base }?plan_id=${ plan.id }&licenses=${ price.licenses }&billing_cycle=${ price.cycle }`;
	const open = ( event ) => {
		if ( ! plainClick( event ) ) {
			return;
		}
		event.preventDefault();
		try {
			new Checkout( { product_id: checkout.product, plan_id: plan.id, public_key: checkout.key } )
				.open( { licenses: price.licenses, billing_cycle: price.cycle } );
		} catch ( error ) {
			window.open( href, '_blank', 'noopener' );
		}
	};
	return <a className={ 'aldv-btn aldv-btn-block ' + className } href={ href } target="_blank" rel="noopener noreferrer" onClick={ open }>
		{ __( 'Get Pro', 'softicon-document-viewer' ) } &rarr;
	</a>;
};

// the free trial set in Freemius: the checkout opens as a trial, without a card when the plan does not ask for one
const TrialButton = ( { checkout, plan, className, children } ) => {
	const mode = plan.trial_card ? 'paid' : 'free';
	const href = `${ checkout.base }?plan_id=${ plan.id }&trial=${ mode }`;
	const open = ( event ) => {
		if ( ! plainClick( event ) ) {
			return;
		}
		event.preventDefault();
		try {
			new Checkout( { product_id: checkout.product, plan_id: plan.id, public_key: checkout.key } ).open( { trial: mode } );
		} catch ( error ) {
			window.open( href, '_blank', 'noopener' );
		}
	};
	return <a className={ className } href={ href } target="_blank" rel="noopener noreferrer" onClick={ open }>{ children }</a>;
};

const trialLabel = ( plan ) => sprintf(
	/* translators: %d: number of days */
	_n( 'Start %d-day free trial', 'Start %d-day free trial', plan.trial, 'softicon-document-viewer' ),
	plan.trial
);

// above the plans: every Pro feature for the trial days, then a plan or back to free
const Trial = ( { checkout, plan } ) => <div className="aldv-card aldv-trial">
	<span className="dashicons dashicons-clock" aria-hidden="true" />
	<div>
		<h3>{ sprintf(
			/* translators: %d: number of days */
			_n( 'Try Pro free for %d day', 'Try Pro free for %d days', plan.trial, 'softicon-document-viewer' ),
			plan.trial
		) }</h3>
		<p>{ plan.trial_card
			? __( 'Every Pro feature on one website. Cancel before the trial ends and you pay nothing.', 'softicon-document-viewer' )
			: __( 'Every Pro feature on one website, no card needed. When the trial ends, pick a plan or keep using the free plugin.', 'softicon-document-viewer' ) }</p>
	</div>
	<TrialButton checkout={ checkout } plan={ plan } className="aldv-btn aldv-btn-amber">{ trialLabel( plan ) } &rarr;</TrialButton>
</div>;

// while Freemius has no paid plan to list, or cannot be reached
const NoPlans = ( { data } ) => <div className="aldv-card aldv-no-plans">
	<span className="dashicons dashicons-clock" aria-hidden="true" />
	<p>{ data.error ? __( 'The Pro plans could not be loaded right now. Please try again later.', 'softicon-document-viewer' ) : __( 'SoftIcon Document Viewer Pro is coming soon.', 'softicon-document-viewer' ) }</p>
</div>;

const Intro = ( { eyebrow, title, children } ) => <div className="aldv-intro">
	<span className="aldv-eyebrow">{ eyebrow }</span>
	<h2>{ title }</h2>
	{ children }
</div>;

const usePlans = () => useApi( '/softicon-document-viewer/v1/dashboard/plans' );

export const Pricing = () => {
	const { data, error, loading } = usePlans();
	if ( loading || error ) {
		return <Status error={ error } />;
	}
	const plan = data.pro;
	const once = plan && 'lifetime' === plan.prices[ 0 ].cycle;

	return <>
		<Intro eyebrow={ __( 'Pricing', 'softicon-document-viewer' ) } title={ once ? __( 'Pay once, use it for life', 'softicon-document-viewer' ) : __( 'Pick your plan', 'softicon-document-viewer' ) }>
			<p>{ __( 'Every plan has all Pro features; pick how many websites you need.', 'softicon-document-viewer' ) }</p>
		</Intro>

		{ plan && plan.trial > 0 && data.checkout && <Trial checkout={ data.checkout } plan={ plan } /> }

		{ plan && data.checkout ? <div className="aldv-plans aldv-plans-3">
			{ plan.prices.map( ( price ) => <div className="aldv-plan" key={ price.licenses }>
				<span className="aldv-plan-tag">{ sites( price.licenses ) }</span>
				<h3>{ plan.title }</h3>
				<Price price={ price } />
				<ProButton checkout={ data.checkout } plan={ plan } price={ price } className="aldv-btn-brand" />
				<ul className="aldv-checks">
					<li>{ sites( price.licenses ) }</li>
					<li>{ __( 'Every free feature', 'softicon-document-viewer' ) }</li>
					{ data.pro_only.map( ( feature ) => <li key={ feature.title }>{ feature.title }</li> ) }
				</ul>
			</div> ) }
		</div> : <NoPlans data={ data } /> }

		{ plan && <Guarantee days={ data.money_back } /> }

		<p className="aldv-note">
			{ __( 'Secure checkout by Freemius. Pro replaces the free plugin and keeps every document you made.', 'softicon-document-viewer' ) }{ ' ' }
			<a href="#/compare">{ __( 'Compare Free and Pro', 'softicon-document-viewer' ) }</a>
		</p>
	</>;
};

const Mark = ( { yes } ) => <span className={ 'aldv-mark ' + ( yes ? 'is-yes' : 'is-no' ) }>
	<span className={ 'dashicons ' + ( yes ? 'dashicons-yes' : 'dashicons-no-alt' ) } aria-hidden="true" />
	<span className="screen-reader-text">{ yes ? __( 'Included', 'softicon-document-viewer' ) : __( 'Not included', 'softicon-document-viewer' ) }</span>
</span>;

export const Compare = () => {
	const { data, error, loading } = usePlans();
	const [ filter, setFilter ] = useState( '' );
	if ( loading || error ) {
		return <Status error={ error } />;
	}
	const plan = data.pro;

	// a section whose name matches keeps all its rows
	const words = filter.trim().toLowerCase();
	const sections = [
		[ __( 'In Free and Pro', 'softicon-document-viewer' ), data.free, true ],
		[ __( 'Only in Pro', 'softicon-document-viewer' ), data.pro_only, false ],
	].map( ( [ title, features, free ] ) => [ title, features.filter( ( feature ) => ! words || title.toLowerCase().includes( words ) || ( feature.title + ' ' + feature.text ).toLowerCase().includes( words ) ), free ] )
		.filter( ( [ , features ] ) => features.length );

	return <>
		<Intro eyebrow={ __( 'Compare', 'softicon-document-viewer' ) } title={ __( 'Free vs Pro at a glance', 'softicon-document-viewer' ) }>
			<p>{ createInterpolateElement( sprintf(
				/* translators: %s: number of features */
				__( 'See what you get when you upgrade. %s features are only in Pro.', 'softicon-document-viewer' ),
				'<strong>' + data.pro_only.length.toLocaleString() + '</strong>'
			), { strong: <strong /> } ) }</p>
		</Intro>

		<div className="aldv-plans">
			<div className="aldv-plan">
				<span className="aldv-plan-tag">{ __( 'Free', 'softicon-document-viewer' ) }</span>
				<h3>{ __( 'Free', 'softicon-document-viewer' ) }</h3>
				<p>{ __( 'Free forever, everything you need to show documents on your site.', 'softicon-document-viewer' ) }</p>
				<p className="aldv-price"><sup>$</sup>0<span>{ __( 'forever', 'softicon-document-viewer' ) }</span></p>
				<span className="aldv-have"><span className="dashicons dashicons-yes" aria-hidden="true" />{ __( 'You already have it', 'softicon-document-viewer' ) }</span>
			</div>
			{ plan && data.checkout && <div className="aldv-plan is-pro">
				<span className="aldv-plan-tag">{ __( 'Pro', 'softicon-document-viewer' ) }</span>
				<h3>{ plan.title }</h3>
				{ plan.text && <p>{ plan.text }</p> }
				<Price price={ plan.prices[ 0 ] } />
				<ProButton checkout={ data.checkout } plan={ plan } price={ plan.prices[ 0 ] } className="aldv-btn-light" />
				{ plan.trial > 0 && <TrialButton checkout={ data.checkout } plan={ plan } className="aldv-more-plans aldv-trial-link">{ trialLabel( plan ) }</TrialButton> }
				{ plan.prices.length > 1 && <a className="aldv-more-plans" href="#/pricing">{ __( 'Plans for more websites', 'softicon-document-viewer' ) }</a> }
			</div> }
		</div>

		{ plan && <MoneyBack days={ data.money_back } /> }

		{ ! plan && <NoPlans data={ data } /> }

		<section className="aldv-breakdown">
			<header>
				<h3 id="aldv-breakdown-title">{ __( 'Feature breakdown', 'softicon-document-viewer' ) }</h3>
				<div className="aldv-filter">
					<span className="dashicons dashicons-search" aria-hidden="true" />
					<input type="search" placeholder={ __( 'Filter features…', 'softicon-document-viewer' ) } aria-label={ __( 'Filter features', 'softicon-document-viewer' ) } value={ filter } onChange={ ( event ) => setFilter( event.target.value ) } />
				</div>
			</header>
			<table className="aldv-compare" aria-labelledby="aldv-breakdown-title">
				<thead><tr>
					<th scope="col">{ __( 'Feature', 'softicon-document-viewer' ) }</th>
					<th scope="col">{ __( 'Free', 'softicon-document-viewer' ) }</th>
					<th scope="col" className="is-pro">{ __( 'Pro', 'softicon-document-viewer' ) }</th>
				</tr></thead>
				{ sections.map( ( [ title, features, free ] ) => <tbody key={ title }>
					<tr className="aldv-compare-group"><th scope="rowgroup" colSpan="3">{ title }</th></tr>
					{ features.map( ( feature ) => <tr key={ feature.title }>
						<th scope="row">{ feature.title }{ feature.text && <small>{ feature.text }</small> }</th>
						<td><Mark yes={ free } /></td>
						<td><Mark yes /></td>
					</tr> ) }
				</tbody> ) }
				{ ! sections.length && <tbody className="aldv-empty"><tr><td colSpan="3">{ __( 'No features match.', 'softicon-document-viewer' ) }</td></tr></tbody> }
			</table>
		</section>
	</>;
};
