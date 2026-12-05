/*
 * ePorner catalog for Lampa (catalog only; no in-Lampa video playback).
 * Search API: https://www.eporner.com/api/v2/video/search/
 */
(function () {
    'use strict';

    if (window.ePornerLampaPluginLoaded) return;
    window.ePornerLampaPluginLoaded = true;

    var COMPONENT = 'eporner_catalog';
    var API = 'https://www.eporner.com/api/v2/video/search/';
    var PAGE_SIZE = 24;

    function Catalog(object) {
        var self = this;
        var scroll = new Lampa.Scroll({ mask: true, over: true });
        var request = new Lampa.Reguest();
        var alive = true;
        var page = object.page || 1;

        this.create = function () {
            self.activity.loader(true);
            var url = API + '?query=all&per_page=' + PAGE_SIZE + '&page=' + page +
                '&thumbsize=medium&order=latest&gay=0&lq=1&format=json';

            request.get(url, function (data) {
                if (!alive) return;
                self.activity.loader(false);

                var videos = data && (data.videos || data.data);
                if (!Array.isArray(videos) || !videos.length) {
                    self.activity.empty();
                    return;
                }

                videos.forEach(function (video) {
                    if (!video || !video.title) return;

                    var title = $('<div class="selector eporner-item" style="padding:1em;border-bottom:1px solid rgba(255,255,255,.12)"></div>');
                    var image = video.image || video.default_thumb || '';
                    var link = video.link || video.url || video.video || '';
                    var details = [video.duration, video.views ? (video.views + ' просмотров') : '']
                        .filter(Boolean).join(' · ');

                    title.append($('<div style="font-size:1.05em"></div>').text(video.title));
                    if (details) title.append($('<div style="opacity:.65;font-size:.8em;margin-top:.35em"></div>').text(details));
                    if (image) title.css({
                        'background-image': 'linear-gradient(90deg, rgba(0,0,0,.8), rgba(0,0,0,.25)), url("' +
                            String(image).replace(/["\\]/g, '') + '")',
                        'background-size': 'cover',
                        'background-position': 'center',
                        'min-height': '4em'
                    });

                    title.on('hover:enter', function () {
                        if (/^https:\/\//i.test(link) && window.open) window.open(link, '_blank');
                        else Lampa.Noty.show('Ссылка на страницу недоступна');
                    });
                    scroll.append(title);
                });
            }, function () {
                if (!alive) return;
                self.activity.loader(false);
                self.activity.empty();
                Lampa.Noty.show('Не удалось загрузить список ePorner');
            });

            return this.render();
        };

        this.render = function () { return scroll.render(); };
        this.destroy = function () {
            alive = false;
            request.clear();
            scroll.destroy();
        };
    }

    function init() {
        if (!window.Lampa || !Lampa.Component || !Lampa.Activity) return;
        if (!Lampa.Component.get(COMPONENT)) Lampa.Component.add(COMPONENT, Catalog);

        var menu = $('.menu .menu__list').eq(0);
        if (!menu.length || menu.find('.eporner-menu-item').length) return;

        var item = $('<li class="menu__item selector eporner-menu-item"><div class="menu__text">ePorner</div></li>');
        item.on('hover:enter', function () {
            Lampa.Activity.push({
                url: '',
                title: 'ePorner',
                component: COMPONENT,
                page: 1
            });
        });
        menu.append(item);
    }

    if (window.appready) init();
    else if (window.Lampa && Lampa.Listener) {
        Lampa.Listener.follow('app', function (event) {
            if (event.type === 'ready') init();
        });
    }
})();
