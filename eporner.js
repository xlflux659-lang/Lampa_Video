/*
 * ePorner catalog for Lampa (catalog only; no in-Lampa video playback).
 * Search API: https://www.eporner.com/api/v2/video/search/
 */
/* ePorner catalog for Lampa: menu button and video cards. */
(function () {
    'use strict';

    if (window.ePornerLampaPluginLoaded === 'v3') return;
    window.ePornerLampaPluginLoaded = 'v3';
    window.ePornerLampaPluginLoaded = 'v11';

    var COMPONENT = 'eporner_catalog';
    var API = 'https://www.eporner.com/api/v2/video/search/';
    var PAGE_SIZE = 24;
    var componentRegistered = false;
    var registered = false;

    function log(message, error) {
        if (window.console && console.log) console.log('[ePorner] ' + message, error || '');
    function imageUrl(video) {
        var image = video.default_thumb || video.image || '';
        if (image && typeof image === 'object') image = image.src || image.url || '';
        if (typeof image !== 'string') return '';
        if (image.indexOf('//') === 0) image = 'https:' + image;
        return image;
    }

    function videoLink(video) {
        var link = video.url || video.link || '';
        if (link && link.indexOf('//') === 0) link = 'https:' + link;
        return link;
    }

    function Catalog(object) {
        var self = this;
        var scroll = new Lampa.Scroll({ mask: true, over: true });
        var request = new Lampa.Reguest();
        var alive = true;
        var page = object.page || 1;
        var page = object && object.page ? object.page : 1;

        this.create = function () {
            self.activity.loader(true);
            var url = API + '?query=all&per_page=' + PAGE_SIZE + '&page=' + page +
                '&thumbsize=medium&order=latest&gay=0&lq=1&format=json';
                '&thumbsize=medium&thumbs=default&order=latest&gay=0&lq=1&format=json';

            // silent() avoids Request.get()'s clear() error in this Lampa build.
            request.get(url, function (data) {
            request.silent(url, function (data) {
                if (!alive) return;
                self.activity.loader(false);

                var videos = data && (data.videos || data.data);
                if (!Array.isArray(videos) || !videos.length) {
                if (!videos || !videos.length) {
                    self.activity.empty();
                    return;
                }

                var grid = $('<div style="display:flex;flex-wrap:wrap;gap:.8em;padding:.6em"></div>');
                scroll.append(grid);

                videos.forEach(function (video) {
                    if (!video || !video.title) return;

                    var title = $('<div class="selector eporner-item" style="padding:1em;border-bottom:1px solid rgba(255,255,255,.12)"></div>');
                    var image = video.image || video.default_thumb || '';
                    var link = video.link || video.url || video.video || '';
                    var details = [video.duration, video.views ? (video.views + ' просмотров') : '']
                        .filter(Boolean).join(' · ');
                    var image = imageUrl(video);
                    var duration = video.length_min || video.duration || '';
                    var views = video.views ? video.views + ' просмотров' : '';
                    var card = $('<div class="selector" style="width:15em;flex:0 0 15em;overflow:hidden;border-radius:.45em;background:rgba(255,255,255,.08)"></div>');
                    var poster = $('<div style="height:9em;background:#111;overflow:hidden"></div>');

                    title.append($('<div style="font-size:1.05em"></div>').text(video.title));
                    if (details) title.append($('<div style="opacity:.65;font-size:.8em;margin-top:.35em"></div>').text(details));
                    if (image) title.css({
                        'background-image': 'linear-gradient(90deg, rgba(0,0,0,.8), rgba(0,0,0,.25)), url("' +
                            String(image).replace(/["\\]/g, '') + '")',
                        'background-size': 'cover',
                        'background-position': 'center',
                        'min-height': '4em'
                    });
                    if (image) {
                        $('<img>').attr('src', image).attr('alt', '').css({
                            width: '100%', height: '100%', 'object-fit': 'cover', display: 'block'
                        }).appendTo(poster);
                    }

                    title.on('hover:enter', function () {
                        if (/^https:\/\//i.test(link) && window.open) window.open(link, '_blank');
                        else Lampa.Noty.show('Ссылка на страницу недоступна');
                    card.append(poster);
                    card.append($('<div style="padding:.55em .65em .7em;height:4.5em;overflow:hidden"></div>')
                        .append($('<div style="font-size:.92em;line-height:1.25em;max-height:2.5em;overflow:hidden"></div>').text(video.title))
                        .append($('<div style="opacity:.65;font-size:.75em;margin-top:.3em"></div>').text([duration, views].filter(Boolean).join(' · '))));

                    card.on('hover:enter', function () {
                        var link = videoLink(video);
                        if (link && window.open) window.open(link, '_blank');
                        else Lampa.Noty.show('Страница видео недоступна');
                    });
                    scroll.append(title);
                    grid.append(card);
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
            if (typeof request.clear === 'function') request.clear();
            if (typeof scroll.destroy === 'function') scroll.destroy();
        };
    }

    function registerComponent() {
        if (componentRegistered) return true;
        if (!window.Lampa || !Lampa.Component || typeof Lampa.Component.add !== 'function') return false;

        try {
            // Avoid Component.get(): it is absent in some Lampa builds.
    function openCatalog() {
        if (!registered) {
            if (!window.Lampa || !Lampa.Component || typeof Lampa.Component.add !== 'function') {
                Lampa.Noty.show('Каталог ePorner не поддерживается этой версией Lampa');
                return;
            }
            Lampa.Component.add(COMPONENT, Catalog);
            componentRegistered = true;
            return true;
            registered = true;
        }
        catch (error) {
            log('Не удалось зарегистрировать экран каталога', error);
            return false;
        }

        Lampa.Activity.push({ url: '', title: 'ePorner', component: COMPONENT, page: 1 });
    }

    function addMenuButton() {
        if (!window.Lampa || !Lampa.Activity || !window.$) return false;
        var menu = $('.menu .menu__list').eq(0);
        if (!menu.length) return false;
        if (menu.find('.eporner-menu-item').length) return true;

        var item = $('<li class="menu__item selector eporner-menu-item">' +
            '<div class="menu__ico"><svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor">' +
            '<path d="M4 4h16v12H4zM2 18h20v2H2z"/></svg></div>' +
            '<div class="menu__text">ePorner</div></li>');

        item.on('hover:enter', function () {
            if (!registerComponent()) {
            try { openCatalog(); }
            catch (error) {
                if (window.console && console.log) console.log('[ePorner] ' + error);
                Lampa.Noty.show('Не удалось открыть каталог ePorner');
                return;
            }
            try {
                Lampa.Activity.push({
                    url: '',
                    title: 'ePorner',
                    component: COMPONENT,
                    page: 1
                });
            }
            catch (error) {
                log('Ошибка открытия каталога', error);
                Lampa.Noty.show('Ошибка открытия каталога ePorner');
            }
        });
        menu.append(item);
        log('Кнопка добавлена в левое меню');
        return true;
    }

    function start() {
        log('Скрипт загружен; ожидаю меню Lampa');
        var attempts = 0;
        var timer = window.setInterval(function () {
            attempts++;
            try {
                if (window.Lampa && Lampa.Component && Lampa.Activity && window.$) {
                    // Keep startup minimal: register the catalog only after the user opens it.
                    if (addMenuButton()) {
                        window.clearInterval(timer);
                        return;
                if (addMenuButton()) {
                    window.clearInterval(timer);
                    return;
                    }
                }
            }
            catch (error) {
                log('Ошибка при добавлении кнопки', error);
                if (window.console && console.log) console.log('[ePorner] menu error: ' + error);
            }

            if (attempts >= 120) {
                window.clearInterval(timer);
                log('Не нашёл список меню Lampa за 60 секунд');
            }
            if (attempts >= 120) window.clearInterval(timer);
        }, 500);
    }

    try { start(); }
    catch (error) { log('Не удалось запустить плагин', error); }
    start();
})();
