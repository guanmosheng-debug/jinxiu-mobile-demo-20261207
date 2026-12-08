// Partner 21001 only. The opening story's 侯府兄长 is a separate character.
globalThis.PartnerArt = Object.freeze({
    src: 'assets/portraits-r57/partner-brother-r57-v04.webp',
    dialogueSrc: 'assets/portraits-r57/partner-brother-r57-dialogue.webp',
    figure(classes = '') {
        const isDialogue = /\b(narrative-partner|negotiation-partner)\b/.test(classes);
        const imgSrc = isDialogue ? this.dialogueSrc : this.src;
        const alt = isDialogue ? '养家大哥 · 剧情对话立绘' : '养家大哥 · 厨神原画';
        return `<div class="partner-art-figure ${classes}" data-partner-art="21001"><img src="${imgSrc}" alt="${alt}" draggable="false"></div>`;
    },
    face(classes = '') { return `<div class="partner-art-face ${classes}" data-partner-art="21001"><img src="${this.src}" alt="养家大哥头像" draggable="false"></div>`; }
});
