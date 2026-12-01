// Las fotos locales (require/import) llegan como un número de recurso
declare module '*.jpg' {
  const recurso: number;
  export default recurso;
}
