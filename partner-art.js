// Partner 21001 only. The opening story's 侯府兄长 is a separate character.
globalThis.PartnerArt = Object.freeze({
    src: 'assets/portraits-r55/partner-brother-r55.webp',
    figure(classes = ''){ return `<div class="partner-art-figure ${classes}" data-partner-art="21001"><img src="${this.src}" alt="养家大哥 · 厨神原画" draggable="false"></div>`; },
    face(classes = ''){ return `<div class="partner-art-face ${classes}" data-partner-art="21001"><img src="${this.src}" alt="养家大哥头像" draggable="false"></div>`; }
});
