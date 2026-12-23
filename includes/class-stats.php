<?php
namespace ALDV_Document_Viewer;

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

// Statistics, all on this site: how often each document is opened and downloaded. The page carries a signed name of
// the document (config stats), the visitor's browser sends an open or a download to aldv/v1/track (src/stats.js).
// No cookie, no address, nothing about the visitor is stored; the limit per address keys a one-minute transient with
// a hash of it. The dashboard's Statistics tab (src/dashboard/Stats.js) shows the totals, All Documents a column each.
// SoftIcon Document Viewer Pro adds the pages read (the aldv_track action), the days and the CSV.
class Stats {

	public function __construct() {
		// before an add-on takes the file's address out of the config (SoftIcon Document Viewer Pro: 20 and 30)
		add_filter( 'aldv_config', array( $this, 'config' ), 15, 2 );
		add_action( 'init', array( $this, 'view_info' ), 20 );
		add_action( 'rest_api_init', array( $this, 'routes' ) );
		// the tables are made or brought up to date on the next admin page after an update
		add_action( 'admin_init', array( 'ALDV_Document_Viewer\Database', 'upgrade' ) );
		add_filter( 'manage_' . Shortcode::TYPE . '_posts_columns', array( $this, 'columns' ), 20 );
		add_action( 'manage_' . Shortcode::TYPE . '_posts_custom_column', array( $this, 'column' ), 10, 2 );
	}

	// counting is on; the aldv_stats filter turns it off (SoftIcon Document Viewer Pro has a setting for it)
	public static function enabled() {
		return (bool) apply_filters( 'aldv_stats', true );
	}

	// logged-in people who can edit posts are not counted, so checking a page does not add opens
	public static function skip_editors() {
		return (bool) apply_filters( 'aldv_stats_skip_editors', true );
	}

	// plain text for React and lists (get_the_title() turns & into &#038;)
	public static function plain( $text ) {
		return trim( html_entity_decode( wp_strip_all_tags( (string) $text ), ENT_QUOTES, 'UTF-8' ) );
	}

	// where the viewer sends its counts (src/stats.js)
	public function view_info() {
		wp_add_inline_script(
			generate_block_asset_handle( Block::NAME, 'viewScript' ),
			'window.aldvView = ' . wp_json_encode( array( 'track' => esc_url_raw( rest_url( 'aldv/v1/track' ) ) ) ) . ';',
			'before'
		);
	}

	private static function sign( $doc ) {
		return substr( hash_hmac( 'sha256', 'aldv-stats|' . $doc['doc'] . '|' . $doc['post'] . '|' . $doc['ext'] . '|' . $doc['title'], wp_salt( 'auth' ) ), 0, 32 );
	}

	// a short name for a file that says nothing about it: never a Media Library id or an address, which would lead to
	// a file an add-on keeps out of the page
	private static function key( $kind, $value ) {
		return $kind . substr( hash_hmac( 'sha256', 'aldv-doc|' . $kind . '|' . $value, wp_salt( 'auth' ) ), 0, 16 );
	}

	// which document a block shows and where: a document of All Documents by its id (also through its shortcode and
	// the Document Library), any other file by a key of its Media Library id or address
	public static function identity( $attributes, $config ) {
		$file = Block::file( $attributes );
		if ( ! $file ) {
			return null;
		}
		$current = get_post();
		if ( $current && Shortcode::TYPE === $current->post_type ) {
			// drawn as part of the document's own post (Shortcode::render, Library::document): the page is the query's
			$doc   = 'd' . $current->ID;
			$title = self::plain( get_the_title( $current ) );
			$post  = (int) get_queried_object_id();
		} else {
			$id    = isset( $attributes['fileId'] ) ? absint( $attributes['fileId'] ) : 0;
			$doc   = $id && wp_get_attachment_url( $id ) === $file['url'] ? self::key( 'm', $id ) : self::key( 'u', $file['url'] );
			$title = isset( $config['name'] ) ? (string) $config['name'] : $file['name'];
			$post  = $current ? (int) $current->ID : (int) get_queried_object_id();
		}
		$doc        = array(
			'doc'   => $doc,
			'post'  => $post,
			'title' => mb_substr( sanitize_text_field( '' !== $title ? $title : $file['name'] ), 0, 255 ),
			'ext'   => $file['ext'],
		);
		$doc['sig'] = self::sign( $doc );
		return $doc;
	}

	public function config( $config, $attributes ) {
		if ( ! self::enabled() ) {
			return $config;
		}
		// people checking their own pages; their pages are not cached, so this is decided here
		if ( self::skip_editors() && current_user_can( 'edit_posts' ) ) {
			return $config;
		}
		$doc = self::identity( $attributes, $config );
		if ( $doc ) {
			$config['stats'] = $doc;
		}
		return $config;
	}

	// the document of a request, or null when its signature does not match
	public static function verify( $data ) {
		foreach ( array( 'doc', 'post', 'title', 'ext', 'sig' ) as $key ) {
			if ( ! isset( $data[ $key ] ) || ! is_scalar( $data[ $key ] ) ) {
				return null;
			}
		}
		$doc = array(
			'doc'   => (string) $data['doc'],
			'post'  => (int) $data['post'],
			'title' => (string) $data['title'],
			'ext'   => (string) $data['ext'],
		);
		if ( ! preg_match( '/^(d[0-9]{1,19}|[mu][0-9a-f]{16})$/', $doc['doc'] ) || ! isset( Block::TYPES[ $doc['ext'] ] ) || ! hash_equals( self::sign( $doc ), (string) $data['sig'] ) ) {
			return null;
		}
		return $doc;
	}

	// a count per visitor address for one minute; the address is only hashed into the key, never stored. Behind a
	// proxy the aldv_client_ip filter can give the visitor's own address
	public static function allow( $prefix, $limit ) {
		$ip  = isset( $_SERVER['REMOTE_ADDR'] ) ? sanitize_text_field( wp_unslash( $_SERVER['REMOTE_ADDR'] ) ) : '';
		$ip  = (string) apply_filters( 'aldv_client_ip', $ip );
		$key = $prefix . md5( $ip . '|' . wp_salt( 'nonce' ) );
		return self::hit( $key, MINUTE_IN_SECONDS ) <= $limit;
	}

	// one more on a counter, and its count now; a counter starts again at 1 once its $window seconds are over. One
	// INSERT … ON DUPLICATE KEY UPDATE, so requests at the same moment can't all read the old count and pass (as they
	// could with a transient); LAST_INSERT_ID(expr) hands the new count back on the same connection
	public static function hit( $key, $window ) {
		Database::upgrade();
		global $wpdb;
		$now = time();
		// phpcs:disable WordPress.DB.DirectDatabaseQuery -- the plugin's own table; a counter is never cached
		$done = $wpdb->query( $wpdb->prepare( 'INSERT INTO %i (name, hits, expires) VALUES (%s, LAST_INSERT_ID(1), %d) ON DUPLICATE KEY UPDATE hits = LAST_INSERT_ID(IF(expires <= %d, 1, hits + 1)), expires = IF(expires <= %d, %d, expires)', Database::table( 'hits' ), $key, $now + $window, $now, $now, $now + $window ) );
		if ( false === $done ) {
			// the table could not be written: a transient, as before 1.8.0
			$count = (int) get_transient( $key ) + 1;
			set_transient( $key, $count, $window );
			return $count;
		}
		$count = (int) $wpdb->insert_id;
		// now and then the counters that ran out go
		if ( 1 === wp_rand( 1, 100 ) ) {
			$wpdb->query( $wpdb->prepare( 'DELETE FROM %i WHERE expires < %d', Database::table( 'hits' ), $now ) );
		}
		// phpcs:enable
		return max( 1, $count );
	}

	// a counter keeps its count for at least $seconds more (a pause that starts now)
	public static function hold( $key, $seconds ) {
		global $wpdb;
		// phpcs:ignore WordPress.DB.DirectDatabaseQuery -- the plugin's own table
		$wpdb->query( $wpdb->prepare( 'UPDATE %i SET expires = GREATEST(expires, %d) WHERE name = %s', Database::table( 'hits' ), time() + $seconds, $key ) );
	}

	// a counter one lower (a try that turned out right)
	public static function unhit( $key ) {
		global $wpdb;
		// phpcs:ignore WordPress.DB.DirectDatabaseQuery -- the plugin's own table
		$wpdb->query( $wpdb->prepare( 'UPDATE %i SET hits = hits - 1 WHERE name = %s AND hits > 0', Database::table( 'hits' ), $key ) );
	}

	// a counter gone, back to 0
	public static function forget( $key ) {
		global $wpdb;
		// phpcs:ignore WordPress.DB.DirectDatabaseQuery -- the plugin's own table
		$wpdb->query( $wpdb->prepare( 'DELETE FROM %i WHERE name = %s', Database::table( 'hits' ), $key ) );
		delete_transient( $key );
	}

	public function routes() {
		register_rest_route(
			'aldv/v1',
			'/track',
			array(
				'methods'             => \WP_REST_Server::CREATABLE,
				'callback'            => array( $this, 'track' ),
				// sent by visitors' browsers: only signed documents count, and a limit per address
				'permission_callback' => '__return_true',
			)
		);
		register_rest_route(
			Dashboard::NS,
			'/dashboard/stats',
			array(
				'methods'             => \WP_REST_Server::READABLE,
				'callback'            => array( $this, 'totals' ),
				'permission_callback' => function () {
					return current_user_can( 'manage_options' );
				},
			)
		);
	}

	public function track( \WP_REST_Request $request ) {
		if ( ! self::enabled() ) {
			return rest_ensure_response( array( 'ok' => false ) );
		}
		$data = json_decode( $request->get_body(), true );
		$data = is_array( $data ) ? $data : array();
		$doc  = self::verify( $data );
		if ( ! $doc ) {
			return new \WP_Error( 'aldv_doc', 'Unknown document.', array( 'status' => 400 ) );
		}
		// a visitor sends a few batches a minute; many more from one address is not reading
		if ( ! self::allow( 'aldv_track_', 120 ) ) {
			return new \WP_Error( 'aldv_busy', 'Too many requests.', array( 'status' => 429 ) );
		}
		$view     = ! empty( $data['view'] );
		$download = ! empty( $data['download'] );
		if ( ! $view && ! $download && empty( $data['pages'] ) ) {
			return rest_ensure_response( array( 'ok' => true ) );
		}

		Database::upgrade();
		global $wpdb;
		// phpcs:disable WordPress.DB.DirectDatabaseQuery -- the plugin's own tables
		if ( $view || $download ) {
			$wpdb->query(
				$wpdb->prepare(
					'INSERT INTO %i (doc, post_id, day, views, downloads) VALUES (%s, %d, %s, %d, %d) ON DUPLICATE KEY UPDATE views = views + VALUES(views), downloads = downloads + VALUES(downloads)',
					Database::table( 'stats' ),
					$doc['doc'],
					max( 0, $doc['post'] ),
					current_time( 'Y-m-d' ),
					$view ? 1 : 0,
					$download ? 1 : 0
				)
			);
		}
		// the first name stays, so a signature made on another page cannot rename a document in the report
		$wpdb->query( $wpdb->prepare( 'INSERT IGNORE INTO %i (doc, title, ext) VALUES (%s, %s, %s)', Database::table( 'docs' ), $doc['doc'], $doc['title'], $doc['ext'] ) );
		// phpcs:enable

		// an add-on counts more of the same request (SoftIcon Document Viewer Pro: the pages read)
		do_action( 'aldv_track', $doc, $data );

		return rest_ensure_response( array( 'ok' => true ) );
	}

	// a document's name and its link: a document of All Documents by its current title
	public static function describe( $doc, $title, $ext ) {
		if ( preg_match( '/^d([0-9]+)$/', $doc, $match ) ) {
			$post = get_post( (int) $match[1] );
			if ( $post && Shortcode::TYPE === $post->post_type ) {
				return array(
					'title' => self::plain( get_the_title( $post ) ),
					'ext'   => $ext,
					'edit'  => current_user_can( 'edit_post', $post->ID ) ? (string) get_edit_post_link( $post->ID, 'raw' ) : '',
				);
			}
		}
		return array(
			'title' => '' !== (string) $title ? (string) $title : __( 'Document', 'softicon-document-viewer' ),
			'ext'   => $ext,
			'edit'  => '',
		);
	}

	// the Statistics tab: opens and downloads since counting began, in all and for the 100 documents opened most
	public function totals() {
		Database::upgrade();
		global $wpdb;
		// phpcs:disable WordPress.DB.DirectDatabaseQuery -- the plugin's own tables
		$all  = $wpdb->get_row( $wpdb->prepare( 'SELECT SUM(views) AS views, SUM(downloads) AS downloads, COUNT(DISTINCT doc) AS docs, MIN(day) AS since FROM %i', Database::table( 'stats' ) ) );
		$rows = $wpdb->get_results(
			$wpdb->prepare(
				'SELECT v.doc, MAX(d.title) AS title, MAX(d.ext) AS ext, SUM(v.views) AS views, SUM(v.downloads) AS downloads FROM %i v LEFT JOIN %i d ON d.doc = v.doc GROUP BY v.doc ORDER BY views DESC, downloads DESC LIMIT 100',
				Database::table( 'stats' ),
				Database::table( 'docs' )
			)
		);
		// phpcs:enable
		$docs = array();
		foreach ( $rows as $row ) {
			$docs[] = array_merge(
				self::describe( $row->doc, $row->title, $row->ext ),
				array(
					'views'     => (int) $row->views,
					'downloads' => (int) $row->downloads,
				)
			);
		}
		return rest_ensure_response(
			array(
				'enabled'   => self::enabled(),
				'views'     => $all ? (int) $all->views : 0,
				'downloads' => $all ? (int) $all->downloads : 0,
				'count'     => $all ? (int) $all->docs : 0,
				'since'     => $all && $all->since ? date_i18n( get_option( 'date_format' ), strtotime( $all->since ) ) : '',
				'docs'      => $docs,
			)
		);
	}

	// All Documents: each document's opens and downloads, read once for the whole list
	public function columns( $columns ) {
		$date = isset( $columns['date'] ) ? array( 'date' => $columns['date'] ) : array();
		unset( $columns['date'] );
		return $columns + array(
			'aldv_opens'     => __( 'Opens', 'softicon-document-viewer' ),
			'aldv_downloads' => __( 'Downloads', 'softicon-document-viewer' ),
		) + $date;
	}

	private $counts = null;

	public function column( $column, $id ) {
		if ( ! in_array( $column, array( 'aldv_opens', 'aldv_downloads' ), true ) ) {
			return;
		}
		if ( null === $this->counts ) {
			global $wp_query, $wpdb;
			$keys         = array();
			$this->counts = array();
			foreach ( isset( $wp_query->posts ) ? (array) $wp_query->posts : array() as $post ) {
				$keys[] = 'd' . ( is_object( $post ) ? (int) $post->ID : (int) $post );
			}
			if ( $keys && Database::ready() ) {
				// phpcs:ignore WordPress.DB.DirectDatabaseQuery, WordPress.DB.PreparedSQLPlaceholders.UnfinishedPrepare, WordPress.DB.PreparedSQL.InterpolatedNotPrepared -- the plugin's own table; the IN list is placeholders
				$rows = $wpdb->get_results( $wpdb->prepare( 'SELECT doc, SUM(views) AS views, SUM(downloads) AS downloads FROM %i WHERE doc IN (' . implode( ',', array_fill( 0, count( $keys ), '%s' ) ) . ') GROUP BY doc', array_merge( array( Database::table( 'stats' ) ), $keys ) ), OBJECT_K );
				foreach ( $rows as $doc => $row ) {
					$this->counts[ $doc ] = array(
						'aldv_opens'     => (int) $row->views,
						'aldv_downloads' => (int) $row->downloads,
					);
				}
			}
		}
		$count = isset( $this->counts[ 'd' . $id ][ $column ] ) ? $this->counts[ 'd' . $id ][ $column ] : 0;
		echo esc_html( number_format_i18n( $count ) );
	}
}
