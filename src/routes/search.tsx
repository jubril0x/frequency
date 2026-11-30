import { createFileRoute } from '@tanstack/react-router';
import { Browse } from '@/features/radio/browse';
import { routeHead } from '@/features/radio/api';
export const Route = createFileRoute('/search')({ head: () => routeHead('Search radio stations', 'Search live radio by station name, country, genre and language.'), component: () => <Browse search/> });
