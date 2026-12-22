/*
 * Loads the provider scripts for the embeds found in news/page content, once and only when the
 * page has one (the CMS stores embeds without scripts, see cms/embeds.py). It also covers the
 * markup imported from WordPress, whose own <script> tags are dropped on save.
 */
(function () {
    'use strict';

    function load(src, attrs) {
        // Old content may still carry the provider script itself
        if (document.querySelector('script[src*="' + src.split('//')[1].split('#')[0] + '"]')) return;
        var s = document.createElement('script');
        s.src = src;
        s.async = true;
        Object.keys(attrs || {}).forEach(function (k) { s.setAttribute(k, attrs[k]); });
        document.body.appendChild(s);
    }

    function has(selector) {
        return document.querySelector(selector) !== null;
    }

    function run() {
        if (has('blockquote.twitter-tweet, blockquote.twitter-video')) {
            if (window.twttr && window.twttr.widgets) window.twttr.widgets.load();
            else load('https://platform.twitter.com/widgets.js', {charset: 'utf-8'});
        }
        if (has('blockquote.instagram-media')) {
            if (window.instgrm) window.instgrm.Embeds.process();
            else load('https://www.instagram.com/embed.js');
        }
        if (has('blockquote.tiktok-embed')) {
            load('https://www.tiktok.com/embed.js');
        }
        if (has('.fb-post, .fb-video')) {
            if (window.FB) {
                window.FB.XFBML.parse();
            } else {
                if (!has('#fb-root')) {
                    var root = document.createElement('div');
                    root.id = 'fb-root';
                    document.body.prepend(root);
                }
                var locale = (document.documentElement.lang || 'en').slice(0, 2) === 'es' ? 'es_LA' : 'en_US';
                load('https://connect.facebook.net/' + locale + '/sdk.js#xfbml=1&version=v19.0', {crossorigin: 'anonymous'});
            }
        }
    }

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', run);
    else run();
})();
