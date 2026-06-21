import { useState, useMemo, useRef, useEffect } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import {
  ArrowLeft,
  Trash2,
  Plus,
  ChevronRight,
  Download,
  Upload,
  BookOpen,
  Sparkles,
  Tag,
  X,
  MessageSquare,
  Home,
  ImageOff,
} from 'lucide-react'
import PageWrapper from '@/components/PageWrapper'
import Tape from '@/components/Tape'
import { useAppStore } from '@/store/useAppStore'
import type { StreetCategory, StreetArchive } from '@/types'

const categoryColors: Record<StreetCategory, string> = {
  '招牌': 'bg-neon-orange',
  '涂鸦': 'bg-neon-pink',
  '小广告': 'bg-electric-teal',
  '方言标语': 'bg-alley-green text-white',
  '其他': 'bg-earth-brown text-white',
}

function getCategoryColor(category: StreetCategory | string): string {
  return categoryColors[category as StreetCategory] || categoryColors['其他']
}

const PLACEHOLDER_IMAGE = 'data:image/svg+xml;utf8,' + encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400"><rect fill="#F5E6C8" width="400" height="400"/><text x="200" y="210" text-anchor="middle" font-size="60" fill="#999">📷</text><text x="200" y="260" text-anchor="middle" font-size="16" fill="#999">暂无图片</text></svg>'
)

export default function ArchiveDetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [newNote, setNewNote] = useState('')
  const [selectedElement, setSelectedElement] = useState<number | null>(null)
  const [importMessage, setImportMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null)

  const archives = useAppStore((state) => state.archives)
  const breadcrumbs = useAppStore((state) => state.breadcrumbs)
  const addBreadcrumb = useAppStore((state) => state.addBreadcrumb)
  const clearBreadcrumbs = useAppStore((state) => state.clearBreadcrumbs)
  const popBreadcrumbTo = useAppStore((state) => state.popBreadcrumbTo)
  const addNote = useAppStore((state) => state.addNote)
  const removeNote = useAppStore((state) => state.removeNote)
  const removeArchive = useAppStore((state) => state.removeArchive)
  const exportData = useAppStore((state) => state.exportData)
  const importData = useAppStore((state) => state.importData)

  const archive = useMemo(() => {
    return archives.find((a) => a.id === id)
  }, [archives, id])

  useEffect(() => {
    if (archive) {
      addBreadcrumb({ archiveId: archive.id, title: archive.title })
    }
    return () => {
    }
  }, [archive?.id])

  const relatedArchives = useMemo(() => {
    if (!archive) return []
    return archives
      .filter((a) => a.id !== archive.id)
      .map((a) => {
        let score = 0
        if (a.category === archive.category) score += 3
        const keywordMatches = a.keywords.filter((k) =>
          archive.keywords.includes(k),
        ).length
        score += keywordMatches * 2
        return { archive: a, score }
      })
      .filter((item) => item.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, 6)
      .map((item) => item.archive)
  }, [archive, archives])

  const handleAddNote = () => {
    if (!newNote.trim() || !archive) return
    addNote(archive.id, newNote.trim())
    setNewNote('')
  }

  const handleRelatedClick = (relatedArchive: StreetArchive) => {
    navigate(`/scanner/archive/${relatedArchive.id}`)
  }

  const handleBreadcrumbClick = (breadcrumbId: string) => {
    popBreadcrumbTo(breadcrumbId)
    navigate(`/scanner/archive/${breadcrumbId}`)
  }

  const handleBackToList = () => {
    clearBreadcrumbs()
    navigate('/scanner/archive')
  }

  const handleExport = () => {
    const data = exportData()
    const blob = new Blob([data], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `街头档案_${new Date().toLocaleDateString('zh-CN').replace(/\//g, '-')}.json`
    link.click()
    URL.revokeObjectURL(url)
  }

  const handleImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = (event) => {
      const content = event.target?.result as string
      const result = importData(content)
      setImportMessage({
        type: result.success ? 'success' : 'error',
        text: result.message,
      })
      setTimeout(() => setImportMessage(null), 3000)
    }
    reader.readAsText(file)
    e.target.value = ''
  }

  const handleDeleteArchive = () => {
    if (!archive) return
    if (window.confirm(`确定要删除档案"${archive.title}"吗？`)) {
      removeArchive(archive.id)
      clearBreadcrumbs()
      navigate('/scanner/archive')
    }
  }

  const sortedNotes = useMemo(() => {
    if (!archive) return []
    return [...archive.notes].sort((a, b) => b.createdAt - a.createdAt)
  }, [archive?.notes])

  if (!archive) {
    return (
      <PageWrapper>
        <div className="text-center py-20">
          <div className="text-6xl mb-4">🔍</div>
          <h3 className="handwritten text-2xl text-ink-black mb-2">档案不存在</h3>
          <p className="text-ink-black/60 mb-6">该档案可能已被删除</p>
          <Link
            to="/scanner/archive"
            className="sticker-btn bg-neon-orange text-white inline-flex items-center gap-2"
          >
            <ArrowLeft size={18} />
            返回档案列表
          </Link>
        </div>
      </PageWrapper>
    )
  }

  return (
    <PageWrapper>
      <div className="mb-6">
        <div className="flex items-center gap-2 text-sm text-ink-black/60 mb-4 flex-wrap">
          <button
            onClick={handleBackToList}
            className="inline-flex items-center gap-1 hover:text-neon-orange transition-colors"
          >
            <Home size={14} />
            档案列表
          </button>
          {breadcrumbs.map((crumb, index) => (
            <div key={crumb.archiveId} className="flex items-center gap-2">
              <ChevronRight size={14} />
              {index === breadcrumbs.length - 1 ? (
                <span className="text-ink-black font-bold">{crumb.title}</span>
              ) : (
                <button
                  onClick={() => handleBreadcrumbClick(crumb.archiveId)}
                  className="hover:text-neon-orange transition-colors"
                >
                  {crumb.title}
                </button>
              )}
            </div>
          ))}
        </div>

        <div className="flex items-center justify-between flex-wrap gap-4">
          <button
            onClick={handleBackToList}
            className="inline-flex items-center gap-2 px-4 py-2 bg-white border-3 border-ink-black font-bold text-ink-black"
            style={{ boxShadow: '3px 3px 0 #1A1A1A' }}
          >
            <ArrowLeft size={18} />
            返回列表
          </button>

          <div className="flex items-center gap-3">
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json"
              className="hidden"
              onChange={handleImport}
            />
            <motion.button
              className="inline-flex items-center gap-2 px-4 py-2 bg-white border-3 border-ink-black font-bold text-ink-black"
              style={{ boxShadow: '3px 3px 0 #1A1A1A' }}
              whileHover={{ x: -2, y: -2, boxShadow: '5px 5px 0 #1A1A1A' }}
              whileTap={{ x: 0, y: 0, boxShadow: '2px 2px 0 #1A1A1A' }}
              onClick={() => fileInputRef.current?.click()}
            >
              <Upload size={16} />
              导入数据
            </motion.button>
            <motion.button
              className="inline-flex items-center gap-2 px-4 py-2 bg-electric-teal text-white border-3 border-ink-black font-bold"
              style={{ boxShadow: '3px 3px 0 #1A1A1A' }}
              whileHover={{ x: -2, y: -2, boxShadow: '5px 5px 0 #1A1A1A' }}
              whileTap={{ x: 0, y: 0, boxShadow: '2px 2px 0 #1A1A1A' }}
              onClick={handleExport}
            >
              <Download size={16} />
              导出数据
            </motion.button>
            <motion.button
              className="inline-flex items-center gap-2 px-4 py-2 bg-neon-pink text-white border-3 border-ink-black font-bold"
              style={{ boxShadow: '3px 3px 0 #1A1A1A' }}
              whileHover={{ x: -2, y: -2, boxShadow: '5px 5px 0 #1A1A1A' }}
              whileTap={{ x: 0, y: 0, boxShadow: '2px 2px 0 #1A1A1A' }}
              onClick={handleDeleteArchive}
            >
              <Trash2 size={16} />
              删除档案
            </motion.button>
          </div>
        </div>

        <AnimatePresence>
          {importMessage && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className={`mt-4 px-4 py-3 border-3 border-ink-black font-bold ${
                importMessage.type === 'success' ? 'bg-alley-green text-white' : 'bg-neon-pink text-white'
              }`}
              style={{ boxShadow: '3px 3px 0 #1A1A1A' }}
            >
              {importMessage.type === 'success' ? '✅' : '❌'} {importMessage.text}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div>
          <div className="relative sticker-border overflow-hidden bg-white">
            <Tape color="yellow" rotate={-4} width={70} className="top-0 left-6" />
            <Tape color="pink" rotate={5} width={60} className="top-0 right-6" />

            <div className="relative bg-wall-cream">
              {archive.imageUrl ? (
                <img
                  src={archive.imageUrl}
                  alt={archive.title || '未命名档案'}
                  className="w-full aspect-square object-cover"
                  onError={(e) => {
                    ;(e.target as HTMLImageElement).src = PLACEHOLDER_IMAGE
                  }}
                />
              ) : (
                <div className="w-full aspect-square flex flex-col items-center justify-center text-ink-black/40">
                  <ImageOff size={64} />
                  <span className="mt-3">暂无图片</span>
                </div>
              )}

              {archive.elements.map((el, i) => (
                <motion.div
                  key={i}
                  className="absolute cursor-pointer"
                  style={{ left: `${el.x}%`, top: `${el.y}%` }}
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ delay: 0.3 + i * 0.1, type: 'spring' }}
                  onClick={() => setSelectedElement(selectedElement === i ? null : i)}
                >
                  <motion.div
                    className={`w-10 h-10 rounded-full border-3 border-ink-black flex items-center justify-center text-white font-bold text-base ${
                      selectedElement === i ? 'bg-neon-orange scale-125' : 'bg-neon-pink'
                    }`}
                    whileHover={{ scale: 1.3 }}
                    animate={selectedElement !== i ? { scale: [1, 1.15, 1] } : {}}
                    transition={{ repeat: Infinity, duration: 2, delay: i * 0.3 }}
                  >
                    {i + 1}
                  </motion.div>
                  <AnimatePresence>
                    {selectedElement === i && (
                      <motion.div
                        className="absolute left-12 top-0 bg-white border-3 border-ink-black px-3 py-2 text-sm font-bold whitespace-nowrap z-10"
                        initial={{ opacity: 0, x: -10 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: -10 }}
                        style={{ boxShadow: '3px 3px 0 #1A1A1A' }}
                      >
                        {el.label}
                        <button
                          className="absolute -top-2 -right-2 w-6 h-6 bg-neon-pink text-white rounded-full border-2 border-ink-black flex items-center justify-center text-xs"
                          onClick={(e) => {
                            e.stopPropagation()
                            setSelectedElement(null)
                          }}
                        >
                          <X size={12} />
                        </button>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </motion.div>
              ))}
            </div>
          </div>

          <div className="mt-6 relative bg-wall-cream sticker-border p-6">
            <Tape color="teal" rotate={-3} width={70} className="top-0 left-1/2 -translate-x-1/2" />
            <div className="pt-4">
              <div className="flex items-center gap-3 mb-4 flex-wrap">
                <span className={`inline-block px-3 py-1 font-bold text-sm border-3 border-ink-black ${getCategoryColor(archive.category)}`}>
                  {archive.category}
                </span>
                <span className="text-ink-black/50 text-sm">
                  #{String(archive.createdAt).slice(-6)}
                </span>
                <span className="text-ink-black/50 text-sm">
                  {new Date(archive.createdAt).toLocaleDateString('zh-CN')}
                </span>
              </div>

              <h1 className="handwritten text-4xl text-ink-black mb-4">{archive.title}</h1>

              <div className="bg-white border-3 border-ink-black p-4 mb-4">
                <h4 className="font-bold text-ink-black mb-3 flex items-center gap-2">
                  <BookOpen size={18} className="text-neon-orange" />
                  完整故事
                </h4>
                {archive.story && archive.story.trim() ? (
                  <p className="text-ink-black/80 leading-relaxed whitespace-pre-wrap">
                    {archive.story}
                  </p>
                ) : (
                  <p className="text-ink-black/40 italic">
                    （暂无故事内容）
                  </p>
                )}
              </div>

              <div className="bg-white/50 border-2 border-dashed border-ink-black/30 p-4">
                <h4 className="font-bold text-ink-black mb-3 flex items-center gap-2">
                  <Sparkles size={16} className="text-neon-orange" />
                  识别到的元素
                </h4>
                <div className="flex flex-wrap gap-2 mb-4">
                  {archive.elements.length > 0 ? (
                    archive.elements.map((el, i) => (
                      <span key={i} className="text-sm bg-white px-3 py-1 border-2 border-ink-black/50">
                        {i + 1}. {el.label}
                      </span>
                    ))
                  ) : (
                    <span className="text-sm text-ink-black/40 italic">（暂无元素标记）</span>
                  )}
                </div>

                <h4 className="font-bold text-ink-black mb-3 flex items-center gap-2">
                  <Tag size={16} className="text-electric-teal" />
                  关键词
                </h4>
                <div className="flex flex-wrap gap-2">
                  {archive.keywords.length > 0 ? (
                    archive.keywords.map((keyword, i) => (
                      <span key={i} className="text-sm bg-electric-teal/20 px-3 py-1 border-2 border-electric-teal/50">
                        #{keyword}
                      </span>
                    ))
                  ) : (
                    <span className="text-sm text-ink-black/40 italic">（暂无关键词）</span>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="space-y-8">
          <div className="relative bg-wall-cream sticker-border p-6">
            <Tape color="yellow" rotate={-3} width={60} className="top-0 left-6" />
            <div className="pt-4">
              <h3 className="handwritten text-2xl text-ink-black mb-4 flex items-center gap-2">
                <MessageSquare size={24} className="text-neon-orange" />
                私人笔记
                <span className="text-sm font-normal text-ink-black/50">（仅自己可见）</span>
              </h3>

              <div className="bg-white border-3 border-ink-black p-4 mb-4">
                <textarea
                  value={newNote}
                  onChange={(e) => setNewNote(e.target.value)}
                  placeholder="写下你的想法、回忆或感受..."
                  className="w-full p-3 border-2 border-ink-black/30 resize-none focus:outline-none focus:border-neon-orange transition-colors"
                  rows={3}
                  maxLength={500}
                />
                <div className="flex items-center justify-between mt-3">
                  <span className="text-xs text-ink-black/40">
                    {newNote.length}/500
                  </span>
                  <motion.button
                    className="inline-flex items-center gap-2 px-4 py-2 bg-neon-orange text-white font-bold border-3 border-ink-black disabled:opacity-50 disabled:cursor-not-allowed"
                    style={{ boxShadow: '3px 3px 0 #1A1A1A' }}
                    whileHover={newNote.trim() ? { x: -2, y: -2, boxShadow: '5px 5px 0 #1A1A1A' } : {}}
                    whileTap={newNote.trim() ? { x: 0, y: 0, boxShadow: '2px 2px 0 #1A1A1A' } : {}}
                    onClick={handleAddNote}
                    disabled={!newNote.trim()}
                  >
                    <Plus size={16} />
                    添加笔记
                  </motion.button>
                </div>
              </div>

              {sortedNotes.length === 0 ? (
                <div className="text-center py-8 text-ink-black/50">
                  <div className="text-4xl mb-2">📝</div>
                  <p>还没有笔记，写下你的第一条吧</p>
                </div>
              ) : (
                <div className="space-y-3 max-h-96 overflow-y-auto pr-2">
                  {sortedNotes.map((note, index) => (
                    <motion.div
                      key={note.id}
                      className="relative bg-white border-2 border-ink-black/50 p-4"
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: index * 0.05 }}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <p className="text-ink-black/80 leading-relaxed flex-1 whitespace-pre-wrap">
                          {note.content}
                        </p>
                        <motion.button
                          className="flex-shrink-0 p-1.5 text-ink-black/40 hover:text-neon-pink hover:bg-neon-pink/10 transition-colors"
                          whileHover={{ scale: 1.1 }}
                          whileTap={{ scale: 0.9 }}
                          onClick={() => removeNote(archive.id, note.id)}
                        >
                          <Trash2 size={16} />
                        </motion.button>
                      </div>
                      <p className="text-xs text-ink-black/40 mt-2">
                        {new Date(note.createdAt).toLocaleString('zh-CN')}
                      </p>
                    </motion.div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {relatedArchives.length > 0 && (
            <div className="relative bg-wall-cream sticker-border p-6">
              <Tape color="pink" rotate={3} width={60} className="top-0 left-6" />
              <div className="pt-4">
                <h3 className="handwritten text-2xl text-ink-black mb-4 flex items-center gap-2">
                  <Sparkles size={24} className="text-neon-pink" />
                  相关发现
                </h3>
                <p className="text-sm text-ink-black/60 mb-4">
                  基于分类和关键词，为你找到 {relatedArchives.length} 个相关档案
                </p>
                <div className="grid grid-cols-2 gap-4">
                  {relatedArchives.map((related, index) => (
                    <motion.div
                      key={related.id}
                      className="relative bg-white sticker-border overflow-hidden cursor-pointer group"
                      style={{ transform: `rotate(${(index % 2 === 0 ? -1 : 1) * 2}deg)` }}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: index * 0.1, type: 'spring' }}
                      whileHover={{ rotate: 0, y: -4, boxShadow: '6px 6px 0 #1A1A1A' }}
                      onClick={() => handleRelatedClick(related)}
                    >
                      <div className="relative aspect-square overflow-hidden">
                        <img
                          src={related.imageUrl}
                          alt={related.title}
                          className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-300"
                        />
                        <div className="absolute top-2 right-2">
                          <span className={`inline-block px-2 py-0.5 text-xs font-bold border-2 border-ink-black ${categoryColors[related.category]}`}>
                            {related.category}
                          </span>
                        </div>
                      </div>
                      <div className="p-3">
                        <h4 className="handwritten text-lg text-ink-black line-clamp-1">
                          {related.title}
                        </h4>
                        <p className="text-xs text-ink-black/50 line-clamp-2 mt-1">
                          {related.story}
                        </p>
                      </div>
                      <div className="absolute inset-0 bg-ink-black/0 group-hover:bg-ink-black/10 transition-colors flex items-center justify-center pointer-events-none">
                        <motion.div
                          className="px-3 py-1.5 bg-white border-2 border-ink-black font-bold text-sm opacity-0 group-hover:opacity-100 transition-opacity"
                          initial={false}
                        >
                          查看详情
                        </motion.div>
                      </div>
                    </motion.div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </PageWrapper>
  )
}
