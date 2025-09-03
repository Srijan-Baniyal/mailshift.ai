import Navigation from "@/components/Navigation";

export default function SignInLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <Navigation />
        <div>{children}</div>
    </>
  );
}
