/** Full-screen placeholder while the session is checked or a part of the app downloads. */
const PageLoader = () => (
  <div className="min-h-screen flex items-center justify-center bg-[#EFF5FF]" role="status">
    <p className="text-gray">Loading...</p>
  </div>
);

export default PageLoader;
