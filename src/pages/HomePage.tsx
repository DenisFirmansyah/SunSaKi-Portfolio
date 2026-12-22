import { useState } from 'react';
import { HeroSection } from '../components/home/HeroSection';
import { SkillsSection } from '../components/home/SkillsSection';
import { LibrarySection } from '../components/home/LibrarySection';
import { AchievementsSection } from '../components/home/AchievementsSection';
import { WebsitePreviewModal } from '../components/modals/WebsitePreviewModal';
import { Model3DModal } from '../components/modals/Model3DModal';
import { Artwork2DModal } from '../components/modals/Artwork2DModal';
import type {
  Artwork2DItem,
  Model3DItem,
  WebsiteProject,
} from '../types/portfolio';

export function HomePage() {
  const [selectedWebsite, setSelectedWebsite] =
    useState<WebsiteProject | null>(null);
  const [selectedModel3D, setSelectedModel3D] = useState<Model3DItem | null>(
    null
  );
  const [selectedArtwork2D, setSelectedArtwork2D] =
    useState<Artwork2DItem | null>(null);

  return (
    <>
      <HeroSection />
      <SkillsSection />
      <LibrarySection
        onSelectWebsite={setSelectedWebsite}
        onSelectModel3D={setSelectedModel3D}
        onSelectArtwork2D={setSelectedArtwork2D}
      />
      <AchievementsSection />

      <WebsitePreviewModal
        project={selectedWebsite}
        onClose={() => setSelectedWebsite(null)}
      />
      <Model3DModal
        model={selectedModel3D}
        onClose={() => setSelectedModel3D(null)}
      />
      <Artwork2DModal
        artwork={selectedArtwork2D}
        onClose={() => setSelectedArtwork2D(null)}
      />
    </>
  );
}
