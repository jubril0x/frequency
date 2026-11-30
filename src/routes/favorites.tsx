import { createFileRoute } from '@tanstack/react-router';
import { PersonalPage } from '@/features/radio/browse';
import { routeHead } from '@/features/radio/api';
export const Route = createFileRoute('/favorites')({ head: () => routeHead('Your favorite frequencies', 'Your collection of favorite global radio stations.'), component: () => <PersonalPage favorites/> });
