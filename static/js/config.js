// Release switches. Each link is a placeholder until it is filled in: a null link still shows its button and
// icon, points nowhere, and carries a small "soon" tag. Paste the real URL when the item is released.
window.GAZEWAM_CONFIG = {
  links: {
    paper: null, // arXiv abstract page, e.g. "https://arxiv.org/abs/XXXX.XXXXX"
    code: "https://github.com/facebookresearch/GazeWAM",
    models: null, // Hugging Face model page: "https://huggingface.co/facebook/GazeWAM" once it is public
    data: "https://github.com/facebookresearch/GazeWAM/blob/main/docs/DATA.md", // data splits and the NymeriaPlus rebuild
    video: "#video", // the video on this page; may become a YouTube link
  },
  // Empty lists hide the author block. Example:
  //   authors: [{ name: "First Author", url: "https://...", aff: [1] }], affiliations: ["University"]
  authors: [
    { name: "Dongze Wu", aff: [1, 2] },
    { name: "Lingni Ma", aff: [1] },
    { name: "Yao Xie", aff: [2] },
    { name: "Ali Behrooz", aff: [1] },
    { name: "Conny Lu", aff: [1] },
  ],
  affiliations: ["Meta", "Georgia Institute of Technology"],
  bibtex: `@article{wu2026gazewam,
  title   = {GazeWAM: Intent-Aware Egocentric World Action Models},
  author  = {Wu, Dongze and Ma, Lingni and Xie, Yao and Behrooz, Ali and Lu, Conny},
  journal = {arXiv preprint},
  year    = {2026}
}`,
};
