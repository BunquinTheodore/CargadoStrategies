/** Legal (legal.html): plain reading. Only the shared chrome and the deep links to a question. */
import { boot } from '../core/main.js';
import { fillCopy } from '../core/lib/page-copy.js';

const PAGE = 'legal';

fillCopy(PAGE);
boot({ page: PAGE });
