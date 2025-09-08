import Navigation from "@/components/Navigation";
import Footer from "@/components/Footer";

export default function SignInLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <Navigation />
        <div>{children}</div>
      <Footer />
    </>
  );
}
