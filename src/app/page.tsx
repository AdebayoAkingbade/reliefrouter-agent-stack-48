import { CommandCenter } from "@/components/command-center";
import { DEMO_SCENARIO } from "@/lib/emergency/demo-scenario";

export default function Home() {
  return <CommandCenter scenario={DEMO_SCENARIO} />;
}
