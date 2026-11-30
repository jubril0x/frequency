import { createFileRoute } from '@tanstack/react-router';
import { Browse } from '@/features/radio/browse';
import { routeHead } from '@/features/radio/api';
export const Route = createFileRoute('/discover')({ head: () => routeHead('Discover global radio', 'Find popular stations, music, international news and local voices from around the world.'), component: () => <Browse /> });
