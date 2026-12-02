/** A soft, fixed wash of an image's colours behind the page. Pass a tiny one. */
const PageAmbient = ({ src }) =>
  src ? (
    <div className="page-ambient" aria-hidden>
      <img src={src} alt="" />
    </div>
  ) : null;

export default PageAmbient;
