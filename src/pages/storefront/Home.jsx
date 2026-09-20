import React, { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { 
  Sparkles, ShieldCheck, Clock, BookOpen, 
  Package, Search, HeartHandshake,
  Layers, FileText, Eye, ArrowRight, ArrowLeft, Filter, CheckCircle2 
} from 'lucide-react';
import { useProducts } from '../../context/ProductContext';
import { CU_DEPARTMENTS } from '../../utils/constants';
import ProductCard from '../../components/cards/ProductCard';
import BlankA4SheetModal from '../../components/modals/BlankA4SheetModal';

export const SECTIONS = [
  {
    id: "all",
    slug: "",
    title: "All Campus Sections",
    shortTitle: "All Sections",
    icon: Sparkles,
    color: "emerald",
    desc: "Browse our complete catalog of practical files, A4 papers, and official sheets."
  },
  {
    id: "practical-files",
    slug: "practical-files",
    title: "University Practical Files & Lab Manuals",
    shortTitle: "Practical Files",
    icon: BookOpen,
    color: "emerald",
    desc: "Official CU gold-embossed hardbound manuals, spiral records, and department folders.",
    highlights: ["Official CU Gold Crest", "80 GSM Lab Paper", "Stitched Spine", "Approved Formats"]
  },
  {
    id: "a4-paper",
    slug: "a4-paper",
    title: "Blank A4 Papers & Ream Bundles",
    shortTitle: "Blank A4 Papers",
    icon: Layers,
    color: "sky",
    desc: "Original JK Copier 75 GSM reams, roommate split packs, and executive bond paper.",
    highlights: ["JK Copier 75 GSM", "Zero Jam Guarantee", "Roommate Split 250s", "Direct Room Delivery"]
  },
  {
    id: "combo-packs",
    slug: "combo-packs",
    title: "Hostel Submission Kits & Combos",
    shortTitle: "Hostel Combos",
    icon: Package,
    color: "amber",
    desc: "All-in-one submission packs: hardbound files + JK paper + document sleeves at discounted prices.",
    highlights: ["Save Up to ₹91", "All-In-One Packs", "Pens & Sleeves Included", "Roommate Split"]
  },
  {
    id: "cu-templates",
    slug: "cu-templates",
    title: "CU Academic Templates & Official Blank Sheets",
    shortTitle: "CU Blank A4 Sheets",
    icon: FileText,
    color: "indigo",
    desc: "Standard Chandigarh University format blank A4 sheets with mandatory 25mm left margin.",
    highlights: ["25mm Lace Margin", "CU Header Block", "Pre-Punched 2-Hole", "Evaluation Table"]
  }
];

export default function Home() {
  const { products } = useProducts();
  const { categorySlug } = useParams();
  const navigate = useNavigate();

  const activeSectionId = categorySlug || 'all';
  const [selectedDept, setSelectedDept] = useState('All Departments');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeSheetModal, setActiveSheetModal] = useState(null);

  const handleSectionSelect = (slug) => {
    if (slug === '' || slug === 'all') {
      navigate('/');
    } else {
      navigate(`/section/${slug}`);
    }
  };

  // Group products by category
  const practicalFiles = products.filter(p => p.category === 'practical-files');
  const a4Papers = products.filter(p => p.category === 'a4-paper');
  const comboPacks = products.filter(p => p.category === 'combo-packs');
  const cuTemplates = products.filter(p => p.category === 'cu-templates');

  const filterProducts = (list) => {
    return list.filter(p => {
      const matchesSearch = !searchQuery.trim() || 
        p.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
        p.description.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesDept = selectedDept === 'All Departments' || 
        p.department === 'All Departments' || 
        p.department === selectedDept;
      return matchesSearch && matchesDept;
    });
  };

  const activeSectionMeta = SECTIONS.find(s => s.id === activeSectionId) || SECTIONS[0];
  const isIndividualSectionView = activeSectionId !== 'all';

  return (
    <div className="space-y-16 pb-24">
      
      {/* 1. Hero Banner */}
      <section className="relative pt-8 sm:pt-14 pb-8 overflow-hidden">
        {/* Glowing background circles */}
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[34rem] h-[34rem] bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute top-1/3 left-1/4 w-80 h-80 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10 text-center space-y-5">
          
          {/* Top Pill */}
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/25 backdrop-blur-md text-emerald-400 text-xs font-semibold shadow-glow-emerald">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Official Chandigarh University Student Supply Hub</span>
          </div>

          {/* Main Headline */}
          <h1 className="text-3xl sm:text-5xl lg:text-6xl font-black tracking-tight text-white max-w-4xl mx-auto leading-[1.12]">
            Practical Files & Blank A4 Papers Delivered To Your{' '}
            <span className="bg-gradient-to-r from-emerald-400 via-teal-300 to-emerald-500 bg-clip-text text-transparent">
              Hostel Room in 35 Mins.
            </span>
          </h1>

          {/* Subtitle */}
          <p className="text-slate-300 text-xs sm:text-base max-w-2xl mx-auto leading-relaxed">
            Choose from our individual sections below: official CU gold-embossed lab manuals, original JK Copier paper reams, submission combos, and standard CU blank margin sheets.
          </p>

          {/* Search Bar */}
          <div className="max-w-md mx-auto relative pt-2">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-5" />
            <input
              type="text"
              placeholder="Search practical files, JK paper reams, blank sheets..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-slate-900/90 border border-slate-700/80 focus:border-emerald-500 rounded-2xl pl-10 pr-4 py-3 text-xs text-white placeholder-slate-500 shadow-xl outline-none transition-all"
            />
          </div>

          {/* Trust Highlights */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 max-w-4xl mx-auto pt-4 text-left">
            <div className="p-3.5 rounded-2xl bg-slate-900/70 border border-slate-800 flex items-center gap-3">
              <div className="p-2 rounded-xl bg-emerald-500/10 text-emerald-400 shrink-0">
                <Clock className="w-4 h-4" />
              </div>
              <div>
                <p className="text-xs font-bold text-white">35 Min Delivery</p>
                <p className="text-[11px] text-slate-400">Hostel room delivery</p>
              </div>
            </div>

            <div className="p-3.5 rounded-2xl bg-slate-900/70 border border-slate-800 flex items-center gap-3">
              <div className="p-2 rounded-xl bg-indigo-500/10 text-indigo-400 shrink-0">
                <ShieldCheck className="w-4 h-4" />
              </div>
              <div>
                <p className="text-xs font-bold text-white">100% CU Format</p>
                <p className="text-[11px] text-slate-400">Department approved</p>
              </div>
            </div>

            <div className="p-3.5 rounded-2xl bg-slate-900/70 border border-slate-800 flex items-center gap-3">
              <div className="p-2 rounded-xl bg-amber-500/10 text-amber-400 shrink-0">
                <Package className="w-4 h-4" />
              </div>
              <div>
                <p className="text-xs font-bold text-white">Direct Room Drop</p>
                <p className="text-[11px] text-slate-400">Zakir, NC & South</p>
              </div>
            </div>

            <div className="p-3.5 rounded-2xl bg-slate-900/70 border border-slate-800 flex items-center gap-3">
              <div className="p-2 rounded-xl bg-rose-500/10 text-rose-400 shrink-0">
                <HeartHandshake className="w-4 h-4" />
              </div>
              <div>
                <p className="text-xs font-bold text-white">Roommate Split</p>
                <p className="text-[11px] text-slate-400">Shared reams & packs</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Individual Section Selector Tabs */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-slate-900/90 backdrop-blur-xl border border-slate-800 rounded-3xl p-2 sm:p-3 shadow-xl flex items-center gap-2 overflow-x-auto scrollbar-none">
          {SECTIONS.map((sec) => {
            const Icon = sec.icon;
            const isSelected = activeSectionId === sec.id;
            return (
              <button
                type="button"
                key={sec.id}
                onClick={() => handleSectionSelect(sec.slug)}
                className={`flex items-center gap-2 px-4 py-2.5 rounded-2xl text-xs font-bold whitespace-nowrap transition-all duration-200 cursor-pointer ${
                  isSelected
                    ? 'bg-gradient-to-r from-emerald-500 to-teal-500 text-slate-950 shadow-lg shadow-emerald-500/20 font-black'
                    : 'bg-slate-950/60 text-slate-400 hover:text-white hover:bg-slate-800/80 border border-slate-800/80'
                }`}
              >
                <Icon className={`w-4 h-4 ${isSelected ? 'text-slate-950' : 'text-slate-400'}`} />
                <span>{sec.shortTitle}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* 3. Dedicated Individual View (when a specific section is focused) */}
      {isIndividualSectionView ? (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8 animate-in fade-in">
          {/* Section Breadcrumb & Header */}
          <div className="bg-gradient-to-br from-slate-900 via-slate-900 to-slate-950 border border-slate-800 rounded-3xl p-6 sm:p-10 shadow-xl space-y-6">
            <div className="flex items-center justify-between">
              <button
                type="button"
                onClick={() => handleSectionSelect('all')}
                className="inline-flex items-center gap-2 text-xs font-bold text-slate-400 hover:text-emerald-400 transition-colors"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Back to All Sections</span>
              </button>

              <span className="text-[11px] font-bold text-emerald-400 uppercase tracking-wide bg-emerald-500/10 px-3 py-1 rounded-full border border-emerald-500/20">
                Individual Section View
              </span>
            </div>

            <div className="max-w-3xl space-y-2">
              <div className="flex items-center gap-2.5">
                <activeSectionMeta.icon className="w-6 h-6 text-emerald-400" />
                <h2 className="text-2xl sm:text-4xl font-black text-white tracking-tight">
                  {activeSectionMeta.title}
                </h2>
              </div>
              <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                {activeSectionMeta.desc}
              </p>
            </div>

            {/* Highlights Chips */}
            {activeSectionMeta.highlights && (
              <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-800/80">
                {activeSectionMeta.highlights.map(h => (
                  <div key={h} className="flex items-center gap-1.5 px-3 py-1 rounded-xl bg-slate-950 border border-slate-800 text-[11px] text-slate-300 font-medium">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                    <span>{h}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Department Filter Bar if on practical files */}
          {activeSectionId === 'practical-files' && (
            <div className="flex flex-wrap items-center gap-2 p-3 bg-slate-900/70 rounded-2xl border border-slate-800 text-xs">
              <span className="text-slate-400 font-medium flex items-center gap-1.5 mr-2">
                <Filter className="w-3.5 h-3.5 text-slate-500" />
                <span>Branch:</span>
              </span>
              {CU_DEPARTMENTS.slice(0, 5).map(dept => (
                <button
                  type="button"
                  key={dept}
                  onClick={() => setSelectedDept(dept)}
                  className={`px-3 py-1 rounded-lg transition-all ${
                    selectedDept === dept
                      ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 font-bold'
                      : 'bg-slate-950 text-slate-400 hover:text-slate-200 border border-slate-800'
                  }`}
                >
                  {dept}
                </button>
              ))}
            </div>
          )}

          {/* Products Grid for this section */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {filterProducts(
              activeSectionId === 'practical-files' ? practicalFiles :
              activeSectionId === 'a4-paper' ? a4Papers :
              activeSectionId === 'combo-packs' ? comboPacks :
              cuTemplates
            ).map(product => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </section>
      ) : (
        /* 4. All Sections View (Distinct Individual Structured Blocks) */
        <div className="space-y-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          
          {/* INDIVIDUAL SECTION 1: PRACTICAL FILES & LAB MANUALS */}
          <section id="practical-files-section" className="bg-slate-900/50 border border-slate-800/90 rounded-3xl p-6 sm:p-8 shadow-2xl space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-4 border-b border-slate-800">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <div className="p-2 rounded-xl bg-emerald-500/10 text-emerald-400">
                    <BookOpen className="w-5 h-5" />
                  </div>
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-400 block">
                      Section 01 • Practical Files
                    </span>
                    <h2 className="text-xl sm:text-2xl font-black text-white tracking-tight">
                      University Practical Files & Lab Manuals
                    </h2>
                  </div>
                </div>
                <p className="text-xs text-slate-400 max-w-2xl mt-1">
                  Official Chandigarh University gold-embossed hardbound manuals, spiral lab records, and department lace folders.
                </p>
              </div>

              <button
                type="button"
                onClick={() => handleSectionSelect('practical-files')}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-950 hover:bg-slate-800 text-emerald-400 text-xs font-bold border border-slate-800 hover:border-emerald-500/40 transition-colors self-start sm:self-auto cursor-pointer"
              >
                <span>View Only Practical Files</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {filterProducts(practicalFiles).map(product => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          </section>

          {/* INDIVIDUAL SECTION 2: BLANK A4 PAPERS & REAMS */}
          <section id="a4-papers-section" className="bg-slate-900/50 border border-slate-800/90 rounded-3xl p-6 sm:p-8 shadow-2xl space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-4 border-b border-slate-800">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <div className="p-2 rounded-xl bg-sky-500/10 text-sky-400">
                    <Layers className="w-5 h-5" />
                  </div>
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-sky-400 block">
                      Section 02 • Paper & Reams
                    </span>
                    <h2 className="text-xl sm:text-2xl font-black text-white tracking-tight">
                      Blank A4 Papers & Ream Bundles
                    </h2>
                  </div>
                </div>
                <p className="text-xs text-slate-400 max-w-2xl mt-1">
                  Original JK Copier 75 GSM full reams, roommate split packs, and executive bond project paper.
                </p>
              </div>

              <button
                type="button"
                onClick={() => handleSectionSelect('a4-paper')}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-950 hover:bg-slate-800 text-sky-400 text-xs font-bold border border-slate-800 hover:border-sky-500/40 transition-colors self-start sm:self-auto cursor-pointer"
              >
                <span>View Only Blank A4 Papers</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {filterProducts(a4Papers).map(product => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          </section>

          {/* INDIVIDUAL SECTION 3: HOSTEL COMBOS & KITS */}
          <section id="combos-section" className="bg-slate-900/50 border border-slate-800/90 rounded-3xl p-6 sm:p-8 shadow-2xl space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-4 border-b border-slate-800">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <div className="p-2 rounded-xl bg-amber-500/10 text-amber-400">
                    <Package className="w-5 h-5" />
                  </div>
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-amber-400 block">
                      Section 03 • Value Packs
                    </span>
                    <h2 className="text-xl sm:text-2xl font-black text-white tracking-tight">
                      Hostel Submission Kits & Combos
                    </h2>
                  </div>
                </div>
                <p className="text-xs text-slate-400 max-w-2xl mt-1">
                  Discounted survival packs: hardbound files + JK copier papers + protective sleeves in one bag.
                </p>
              </div>

              <button
                type="button"
                onClick={() => handleSectionSelect('combo-packs')}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-950 hover:bg-slate-800 text-amber-400 text-xs font-bold border border-slate-800 hover:border-amber-500/40 transition-colors self-start sm:self-auto cursor-pointer"
              >
                <span>View Only Hostel Combos</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-2 gap-6">
              {filterProducts(comboPacks).map(product => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          </section>

          {/* INDIVIDUAL SECTION 4: CU TEMPLATES — BLANK A4 SHEETS ONLY */}
          <section id="cu-templates-section" className="bg-slate-900/50 border border-indigo-500/30 rounded-3xl p-6 sm:p-8 shadow-2xl space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-4 border-b border-slate-800">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <div className="p-2 rounded-xl bg-indigo-500/10 text-indigo-400">
                    <FileText className="w-5 h-5" />
                  </div>
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-400 block">
                      Section 04 • CU Templates (Blank Sheets)
                    </span>
                    <h2 className="text-xl sm:text-2xl font-black text-white tracking-tight">
                      CU Blank A4 Sheets (Official Margin & Header)
                    </h2>
                  </div>
                </div>
                <p className="text-xs text-slate-400 max-w-2xl mt-1">
                  Pre-printed with the mandatory 25mm left margin, experiment log boxes, and faculty sign table.
                </p>
              </div>

              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setActiveSheetModal(cuTemplates[0])}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-500 hover:bg-indigo-400 text-white text-xs font-bold shadow-lg shadow-indigo-500/20 active:scale-95 transition-all cursor-pointer"
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>Preview Margin Sheet</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleSectionSelect('cu-templates')}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-950 hover:bg-slate-800 text-indigo-400 text-xs font-bold border border-slate-800 hover:border-indigo-500/40 transition-colors cursor-pointer"
                >
                  <span>View Only Template Sheets</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {filterProducts(cuTemplates).map(product => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          </section>

        </div>
      )}

      {/* Hostel Room Delivery Notice */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-gradient-to-br from-slate-900 via-slate-900 to-slate-950 rounded-3xl border border-slate-800 p-8 sm:p-12 shadow-xl">
          <div className="max-w-3xl">
            <span className="text-xs font-bold text-emerald-400 uppercase tracking-wider">Hostel Delivery Network</span>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-white mt-1">
              Fulfillment to Zakir, NC & South Campus Hostels
            </h2>
            <p className="text-slate-400 text-xs sm:text-sm mt-2 leading-relaxed">
              We operate dedicated delivery runners stationed inside Chandigarh University to deliver your practical files and blank papers straight to your room door or block gate within 35 minutes.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-8">
            <div className="p-5 rounded-2xl bg-slate-950/70 border border-slate-800 space-y-2">
              <div className="w-8 h-8 rounded-xl bg-emerald-500/10 text-emerald-400 flex items-center justify-center font-bold text-sm">
                1
              </div>
              <h4 className="font-bold text-white text-sm">Pick Your Room Location</h4>
              <p className="text-xs text-slate-400 leading-relaxed">
                Choose your hostel block (Zakir A-D, NC 1-11, Shivalik, etc.) and enter your room number at checkout.
              </p>
            </div>

            <div className="p-5 rounded-2xl bg-slate-950/70 border border-slate-800 space-y-2">
              <div className="w-8 h-8 rounded-xl bg-emerald-500/10 text-emerald-400 flex items-center justify-center font-bold text-sm">
                2
              </div>
              <h4 className="font-bold text-white text-sm">Packed with Protective Sleeves</h4>
              <p className="text-xs text-slate-400 leading-relaxed">
                Practical files and A4 paper reams are sealed in waterproof packaging so your submissions remain clean and intact.
              </p>
            </div>

            <div className="p-5 rounded-2xl bg-slate-950/70 border border-slate-800 space-y-2">
              <div className="w-8 h-8 rounded-xl bg-emerald-500/10 text-emerald-400 flex items-center justify-center font-bold text-sm">
                3
              </div>
              <h4 className="font-bold text-white text-sm">WhatsApp Ping on Arrival</h4>
              <p className="text-xs text-slate-400 leading-relaxed">
                Our floor runner sends you a WhatsApp message when stepping into your corridor or hostel reception.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Interactive Sheet Preview Modal */}
      {activeSheetModal && (
        <BlankA4SheetModal
          isOpen={!!activeSheetModal}
          product={activeSheetModal}
          onClose={() => setActiveSheetModal(null)}
        />
      )}
    </div>
  );
}
