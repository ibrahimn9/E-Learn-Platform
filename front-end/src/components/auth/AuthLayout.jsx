import ThemeToggle from "../ui/ThemeToggle";

/** The centred column of the sign-in, password and email-check screens. */
const AuthLayout = ({ children }) => (
  <main className="min-h-screen w-full auth-bg flex justify-center items-center py-10">
    <ThemeToggle className="absolute top-4 right-4" />
    <div className="w-[95%] md:w-[70%] lg:w-[42%] flex flex-col items-center">{children}</div>
  </main>
);

export default AuthLayout;
