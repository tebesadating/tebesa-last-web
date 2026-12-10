import Container from "../components/Container";
import Button from "../components/Button";
import Portrait from "../components/Portrait";

export default function NotFound() {
  return (
    <section className="bg-gradient-to-b from-peach/70 to-cream pt-36 pb-24">
      <Container className="flex flex-col items-center text-center">
        <Portrait seed={5} className="h-36 w-36 shadow-card" rounded="rounded-full" label="Illustrated person looking around" />
        <h1 className="mt-8 text-5xl font-medium md:text-7xl">Lost your way?</h1>
        <p className="mt-4 max-w-md text-lg text-plum-soft">We couldn't find that page. Let's get you somewhere nicer.</p>
        <Button to="/" arrow className="mt-8">Back to home</Button>
      </Container>
    </section>
  );
}
