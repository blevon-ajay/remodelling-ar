/** On the web preview the picture simply downloads. */
export async function savePicture(dataUrl: string): Promise<'saved' | 'shared' | 'failed'> {
  const a = document.createElement('a');
  a.href = dataUrl;
  a.download = 'remodel-design.jpg';
  document.body.appendChild(a);
  a.click();
  a.remove();
  return 'saved';
}
