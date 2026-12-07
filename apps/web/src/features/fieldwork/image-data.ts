export async function imageData(file: File) {
  if (!file.type.startsWith("image/")) throw new Error("Vyberte fotografii.");
  const bitmap = await createImageBitmap(file);
  try {
    const ratio = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height)),
      canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(bitmap.width * ratio));
    canvas.height = Math.max(1, Math.round(bitmap.height * ratio));
    canvas
      .getContext("2d")!
      .drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    for (const q of [0.8, 0.6, 0.4, 0.2]) {
      const data = canvas.toDataURL("image/jpeg", q).split(",")[1]!;
      if (data.length <= 349528) return data;
    }
    throw new Error("Fotografie je příliš velká; zvolte menší.");
  } finally {
    bitmap.close();
  }
}
