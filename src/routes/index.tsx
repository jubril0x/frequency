import { createFileRoute } from '@tanstack/react-router';
import { Explorer } from '@/features/radio/explorer';
import { routeHead } from '@/features/radio/api';
export const Route = createFileRoute('/')({ head: () => routeHead('Explore the world live', 'Explore an interactive world atlas and listen to real live radio stations from across the globe.'), component: Explorer });
