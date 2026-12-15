(async function(){
  try {
    if (!window.DecompressionStream) throw new Error("このブラウザーは圧縮データの展開に対応していません。");
    const chunkCount = 25;
    const chunks = await Promise.all(Array.from({length:chunkCount}, async (_, index) => {
      const name = "race-mode-part" + String(index).padStart(3, "0") + ".txt";
      const response = await fetch(name, {cache:"no-store"});
      if (!response.ok) throw new Error("ゲームデータの一部を読み込めませんでした: " + name);
      return response.text();
    }));
    const binary = atob(chunks.join(""));
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
    const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream("gzip"));
    const bundle = JSON.parse(await new Response(stream).text());
    const style = document.createElement("style");
    style.setAttribute("data-dbrace-style", "");
    style.textContent = bundle.css;
    document.head.appendChild(style);
    const url = URL.createObjectURL(new Blob([bundle.js], {type:"text/javascript"}));
    try { await import(url); } finally { URL.revokeObjectURL(url); }
  } catch (error) {
    console.error("三日坊主タイピング GAME MODE の読み込みに失敗しました。", error);
  }
})();
