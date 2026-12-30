import { publishedGreetings } from '../../services/publication';
import { Router } from 'express';
import { Category, Greeting, Language, Page, Settings } from '../../models';
import { appStrings } from '../../services/i18nService';
import { ApiError } from '../../utils/errors';
import { localize } from '../../utils/localize';
import { categoryJSON, greetingJSON, pageJSON } from '../../utils/serializers';
import { list, ok as okResponse } from '../../utils/response';

const router = Router();

function defaultSettings() {
  return {
    profileMenu: [],
    support: [],
    policies: [],
    minAppVersion: '1.0.0',
    forceUpdate: false,
    rateAppAfterShares: 3,
    trialBanner: { en: '', hi: '' },
  };
}

router.get('/app/config', async (req, res, next) => {
  try {
    const lang = req.lang || 'en';
    const [languages, settingsDoc] = await Promise.all([
      Language.find({ active: true }).sort({ order: 1, code: 1 }).lean(),
      Settings.findOne({ key: 'app' }).lean(),
    ]);
    const settings = { ...defaultSettings(), ...(settingsDoc || {}) };
    okResponse(res, {
      homeAd: settingsDoc?.homeAd?.enabled ? settingsDoc.homeAd : null,
      languages: languages.map((l) => ({ code: l.code, nativeName: l.nativeName })),
      profileMenu: (settings.profileMenu as any[]).map((item) => ({ ...item, label: localize(item?.label, lang) })),
      support: (settings.support as any[]).map((item) => ({ ...item, label: localize(item?.label, lang) })),
      policies: (settings.policies as any[]).map((item) => ({ ...item, title: localize(item?.title, lang) })),
      minAppVersion: settings.minAppVersion,
      forceUpdate: settings.forceUpdate,
      rateAppAfterShares: settings.rateAppAfterShares,
      trialBanner: localize(settings.trialBanner, lang),
    });
  } catch (error) {
    next(error);
  }
});

router.get('/app/strings', async (req, res, next) => {
  try {
    okResponse(res, await appStrings(req.lang || 'en'));
  } catch (error) {
    next(error);
  }
});

router.get('/categories', async (req, res, next) => {
  try {
    const categories = await Category.find({ active: true }).sort({ order: 1, name: 1 }).lean();
    const byParent = new Map<string, any[]>();
    for (const category of categories) {
      const key = category.parentId ? String(category.parentId) : 'root';
      if (!byParent.has(key)) byParent.set(key, []);
      byParent.get(key)!.push(category);
    }
    const roots = (byParent.get('root') || []).map((root) => categoryJSON(root, req.lang || 'en', byParent.get(String(root._id)) || []));
    okResponse(res, roots);
  } catch (error) {
    next(error);
  }
});

router.get('/greetings', async (req, res, next) => {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 20));
    const filter: any = {};
    if (req.query.category) filter.category = req.query.category;
    const lang = req.lang || 'en';
    // Single-language admin uploads default to English; use the same fallback as localize().
    filter.$or = [{ language: { $in: [lang, 'en'] } }, { language: { $exists: false } }];
    filter.$and = [publishedGreetings()];
    if (req.query.search) {
      const search = new RegExp(String(req.query.search), 'i');
      filter.$and.push({ $or: [{ 'title.en': search }, { 'title.hi': search }, { title: search }] });
    }
    const [items, total] = await Promise.all([
      Greeting.find(filter).populate('category').sort({ publishAt: -1, createdAt: -1 }).skip((page - 1) * limit).limit(limit).lean(),
      Greeting.countDocuments(filter),
    ]);
    list(res, items.map((g) => greetingJSON(g, lang)), page, total);
  } catch (error) {
    next(error);
  }
});

router.get('/greetings/:id', async (req, res, next) => {
  try {
    const greeting = await Greeting.findOne({ _id: req.params.id, ...publishedGreetings() }).populate('category').lean();
    if (!greeting) throw new ApiError(404, 'GREETING_NOT_FOUND', 'Greeting not found');
    okResponse(res, greetingJSON(greeting, req.lang || 'en'));
  } catch (error) {
    next(error);
  }
});

router.get('/pages/:slug', async (req, res, next) => {
  try {
    const lang = req.lang || 'en';
    const page = await Page.findOne({ slug: req.params.slug, language: lang }).lean();
    const fallback = page ? null : await Page.findOne({ slug: req.params.slug, language: 'en' }).lean();
    const doc = page || fallback;
    if (!doc) throw new ApiError(404, 'PAGE_NOT_FOUND', 'Page not found');
    okResponse(res, pageJSON(doc));
  } catch (error) {
    next(error);
  }
});

export default router;
