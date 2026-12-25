/** Story (story.html): config copy (the founder's name, portrait and first name on the button), then the shared chrome. */
import { boot } from '../core/main.js';
import { fillCopy } from '../core/lib/page-copy.js';

const PAGE = 'story';

fillCopy(PAGE);
boot({ page: PAGE });
