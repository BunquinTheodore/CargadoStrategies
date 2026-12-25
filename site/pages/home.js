/**
 * Home (index.html): the promise, the service register, how it works, four
 * situations, the three own services, the partner services and the questions.
 * Config copy first (nothing jumps after boot), then the shared chrome, then
 * the register and the message composer.
 */
import { boot, mountSections } from '../core/main.js';
import { fillCopy } from '../core/lib/page-copy.js';
import { initRegister } from '../core/ui/register.js';
import { HERO_VARIANT } from '../assets/js/config.js';
import { OneMessage } from '../sections/home/one-message/OneMessage.js';

const PAGE = 'home';
const TRIAD_TITLE = '<span class="hero__line">Protect. Plan.</span> <span class="hero__line">Delegate.</span>';

if (HERO_VARIANT === 'triad') document.querySelector('[data-hero-title]').innerHTML = TRIAD_TITLE;
fillCopy(PAGE);
const booted = boot({ page: PAGE });
initRegister(document.querySelector('[data-register]'));
mountSections([OneMessage], booted);
