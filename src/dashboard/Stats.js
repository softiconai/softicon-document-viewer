// The Statistics tab: how often each document has been opened and downloaded since counting began
// (includes/class-stats.php). SoftIcon Document Viewer Pro puts its own tab here, with the days, pages and CSV.
import { __, _n, sprintf } from '@wordpress/i18n';
import { useApi } from './api';
import Status from './Status';

const number = ( value ) => Number( value || 0 ).toLocaleString();

const Stats = ( { config } ) => {
	const { data, error, loading } = useApi( '/softicon-document-viewer/v1/dashboard/stats' );

	return <section className="aldv-stats">
		<header className="aldv-stats-head">
			<div>
				<span className="aldv-eyebrow">{ __( 'Statistics', 'softicon-document-viewer' ) }</span>
				<h2>{ __( 'How often your documents are read', 'softicon-document-viewer' ) }</h2>
				<p>{ __( 'Opens and downloads, counted on your own site. No cookies, and nothing about the visitor is stored. Your own visits while logged in are left out.', 'softicon-document-viewer' ) }</p>
			</div>
		</header>

		{ loading || error ? <Status error={ error } /> : <>
			{ ! data.enabled && <div className="notice notice-warning inline"><p>{ __( 'Counting is off.', 'softicon-document-viewer' ) }</p></div> }

			<div className="aldv-tiles">
				<div className="aldv-tile"><span>{ __( 'Opens', 'softicon-document-viewer' ) }</span><strong>{ number( data.views ) }</strong></div>
				<div className="aldv-tile"><span>{ __( 'Downloads', 'softicon-document-viewer' ) }</span><strong>{ number( data.downloads ) }</strong></div>
				<div className="aldv-tile"><span>{ __( 'Documents', 'softicon-document-viewer' ) }</span><strong>{ number( data.count ) }</strong></div>
			</div>
			{ data.since && <p className="aldv-stats-period">{ sprintf(
				/* translators: %s: the date counting began */
				__( 'Since %s', 'softicon-document-viewer' ),
				data.since
			) }</p> }

			<h3 className="aldv-title">{ __( 'Documents', 'softicon-document-viewer' ) }</h3>
			{ data.docs.length ? <div className="aldv-docs aldv-stats-docs">
				<div className="aldv-docs-scroll">
					<table className="aldv-docs-table">
						<thead><tr>
							<th>{ __( 'Document', 'softicon-document-viewer' ) }</th>
							<th className="aldv-num">{ __( 'Opens', 'softicon-document-viewer' ) }</th>
							<th className="aldv-num">{ __( 'Downloads', 'softicon-document-viewer' ) }</th>
						</tr></thead>
						<tbody>
							{ data.docs.map( ( doc, index ) => <tr key={ index }>
								<td className="aldv-docs-post">
									<span className="aldv-stats-name">
										{ doc.ext && <span className={ 'aldv-ext aldv-ext-' + doc.ext }>{ doc.ext.toUpperCase() }</span> }
										{ doc.edit ? <a href={ doc.edit }>{ doc.title }</a> : <strong>{ doc.title }</strong> }
									</span>
								</td>
								<td className="aldv-num">{ number( doc.views ) }</td>
								<td className="aldv-num">{ number( doc.downloads ) }</td>
							</tr> ) }
						</tbody>
					</table>
				</div>
			</div> : <div className="aldv-card aldv-docs-empty">
				<span className="dashicons dashicons-chart-bar" aria-hidden="true" />
				<p>{ __( 'No opens yet. Counting starts when visitors open a page with a document.', 'softicon-document-viewer' ) }</p>
			</div> }
			{ data.docs.length > 0 && <p className="aldv-muted aldv-stats-note">{ sprintf(
				/* translators: %d: number of documents */
				_n( '%d document, the most opened first.', '%d documents, the most opened first.', data.docs.length, 'softicon-document-viewer' ),
				data.docs.length
			) }</p> }
		</> }

		{ /* what Pro adds here; only a note, the free plugin has none of its code */ }
		{ ! config.pro && <div className="aldv-card aldv-stats-pro">
			<span className="dashicons dashicons-chart-area" aria-hidden="true" />
			<p>
				<strong>{ __( 'Pro feature', 'softicon-document-viewer' ) }</strong>{ ' ' }
				{ __( 'Opens per day as a chart, any date range, the pages read in each document, top documents and a CSV export.', 'softicon-document-viewer' ) }{ ' ' }
				<a href="#/pricing">{ __( 'See Pro', 'softicon-document-viewer' ) }</a>
			</p>
		</div> }
	</section>;
};

export default Stats;
