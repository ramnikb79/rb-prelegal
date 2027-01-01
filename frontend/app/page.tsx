import MndaCreator from "@/components/mnda-creator";
import { stripCoverPageLinks } from "@/lib/mnda";
import { loadStandardTerms } from "@/lib/load-standard-terms";

export default async function Home() {
  const standardTerms = stripCoverPageLinks(await loadStandardTerms());
  return <MndaCreator standardTerms={standardTerms} />;
}
