import { useRef, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowLeft, Trash2, Download, Upload, Eye, ImageOff } from 'lucide-react'
import PageWrapper from '@/components/PageWrapper'
import Tape from '@/components/Tape'
import { useAppStore } from '@/store/useAppStore'
import type { StreetCategory } from '@/types'

const categoryColors: Record<StreetCategory, string> = {
  '招牌': 'bg-neon-orange',
  '涂鸦': 'bg-neon-pink',
  '小广告': 'bg-electric-teal',
  '方言标语': 'bg-alley-green text-white',
  '其他': 'bg-earth-brown text-white',
}

const PLACEHOLDER_IMAGE = 'data:image/svg+xml;utf8,' + encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400"><rect fill="#F5E6C8" width="400" height="400"/><text x="200" y="210" text-anchor="middle" font-size="60" fill="#999">📷</text><text x="200" y="260" text-anchor="middle" font-size="16" fill="#999">暂无图片</text></svg>'
)

function getCategoryColor(category: StreetCategory | string): string {
  return categoryColors[category as StreetCategory] || categoryColors['其他']
}

function isValidCategory(cat: string): cat is StreetCategory {
  return ['招牌', '涂鸦', '小广告', '方言标语', '其他'].includes(cat)
}

export default function ArchivePage() {
  const navigate = useNavigate()
  const fileInputRef = useRef<HTMLInputElement>(null)
  const archives = useAppStore((state) => state.archives)
  const removeArchive = useAppStore((state) => state.removeArchive)
  const clearBreadcrumbs = useAppStore((state) => state.clearBreadcrumbs)
  const exportData = useAppStore((state) => state.exportData)
  const importData = useAppStore((state) => state.importData)
  const [importMessage, setImportMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null)

  const handleCardClick = (archiveId: string) => {
    clearBreadcrumbs()
    navigate(`/scanner/archive/${archiveId}`)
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

  return (
    <PageWrapper>
      <div className="flex items-center justify-between mb-8 flex-wrap gap-4">
        <Link
          to="/scanner"
          className="inline-flex items-center gap-2 px-4 py-2 bg-white border-3 border-ink-black font-bold text-ink-black"
          style={{ boxShadow: '3px 3px 0 #1A1A1A' }}
        >
          <ArrowLeft size={18} />
          返回扫描仪
        </Link>
        <h1 className="handwritten text-3xl md:text-4xl text-ink-black">
          📁 我的街头档案 ({archives.length})
        </h1>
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
            导入
          </motion.button>
          <motion.button
            className="inline-flex items-center gap-2 px-4 py-2 bg-electric-teal text-white border-3 border-ink-black font-bold"
            style={{ boxShadow: '3px 3px 0 #1A1A1A' }}
            whileHover={{ x: -2, y: -2, boxShadow: '5px 5px 0 #1A1A1A' }}
            whileTap={{ x: 0, y: 0, boxShadow: '2px 2px 0 #1A1A1A' }}
            onClick={handleExport}
          >
            <Download size={16} />
            导出
          </motion.button>
        </div>
      </div>

      <AnimatePresence>
        {importMessage && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className={`mb-6 px-4 py-3 border-3 border-ink-black font-bold ${
              importMessage.type === 'success' ? 'bg-alley-green text-white' : 'bg-neon-pink text-white'
            }`}
            style={{ boxShadow: '3px 3px 0 #1A1A1A' }}
          >
            {importMessage.type === 'success' ? '✅' : '❌'} {importMessage.text}
          </motion.div>
        )}
      </AnimatePresence>

      {archives.length === 0 ? (
        <motion.div
          className="text-center py-20 bg-white sticker-border"
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
        >
          <div className="text-6xl mb-4">📭</div>
          <h3 className="handwritten text-2xl text-ink-black mb-2">档案夹是空的</h3>
          <p className="text-ink-black/60 mb-6">快去扫描一些街头元素吧！</p>
          <Link
            to="/scanner"
            className="sticker-btn bg-neon-orange text-white inline-flex items-center"
          >
            📸 去扫描
          </Link>
        </motion.div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {archives.map((archive, index) => (
            <motion.div
              key={archive.id}
              className="relative bg-white sticker-border overflow-hidden group cursor-pointer"
              style={{ transform: `rotate(${(index % 3 - 1) * 2}deg)` }}
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.1, type: 'spring' }}
              whileHover={{ rotate: 0, y: -4, boxShadow: '8px 8px 0 #1A1A1A' }}
              onClick={() => handleCardClick(archive.id)}
            >
              <Tape color="yellow" rotate={-4} width={60} className="top-0 left-4" />

              <div className="relative aspect-square overflow-hidden bg-wall-cream">
                {archive.imageUrl ? (
                  <img
                    src={archive.imageUrl}
                    alt={archive.title || '未命名档案'}
                    className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-300"
                    onError={(e) => {
                      ;(e.target as HTMLImageElement).src = PLACEHOLDER_IMAGE
                    }}
                  />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center text-ink-black/40">
                    <ImageOff size={48} />
                    <span className="mt-2 text-sm">暂无图片</span>
                  </div>
                )}
                <div className="absolute top-2 right-2">
                  <span className={`inline-block px-2 py-1 text-xs font-bold border-2 border-ink-black ${getCategoryColor(archive.category)}`}>
                    {isValidCategory(archive.category) ? archive.category : '其他'}
                  </span>
                </div>
                <div className="absolute inset-0 bg-ink-black/0 group-hover:bg-ink-black/20 transition-colors flex items-center justify-center gap-2">
                  <motion.div
                    className="px-3 py-1.5 bg-white border-2 border-ink-black font-bold text-sm opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-1"
                    initial={false}
                  >
                    <Eye size={14} />
                    查看详情
                  </motion.div>
                </div>
                <motion.button
                  className="absolute bottom-2 right-2 p-2 bg-neon-pink text-white border-2 border-ink-black opacity-0 group-hover:opacity-100 transition-opacity z-10"
                  style={{ boxShadow: '2px 2px 0 #1A1A1A' }}
                  onClick={(e) => {
                    e.stopPropagation()
                    removeArchive(archive.id)
                  }}
                  whileHover={{ scale: 1.1 }}
                  whileTap={{ scale: 0.9 }}
                >
                  <Trash2 size={16} />
                </motion.button>
              </div>

              <div className="p-4">
                <h3 className="handwritten text-xl text-ink-black mb-2">
                  {archive.title || '未命名档案'}
                </h3>
                <p className="text-sm text-ink-black/70 line-clamp-3 leading-relaxed">
                  {archive.story || <span className="italic text-ink-black/40">（暂无故事内容）</span>}
                </p>
                <div className="flex items-center justify-between mt-3">
                  <p className="text-xs text-ink-black/40">
                    {typeof archive.createdAt === 'number'
                      ? new Date(archive.createdAt).toLocaleDateString('zh-CN')
                      : '未知日期'}
                  </p>
                  {archive.notes && archive.notes.length > 0 && (
                    <span className="text-xs bg-neon-orange/20 text-neon-orange px-2 py-0.5 border border-neon-orange/50">
                      📝 {archive.notes.length} 条笔记
                    </span>
                  )}
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      )}
    </PageWrapper>
  )
}
