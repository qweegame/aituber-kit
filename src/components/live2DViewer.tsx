'use client'

import { useEffect, useRef, useState } from 'react'
import dynamic from 'next/dynamic'
import Script from 'next/script'
import homeStore from '@/features/stores/home'
import toastStore from '@/features/stores/toast'

const Live2DComponent = dynamic(
  () => {
    console.log('Loading Live2DComponent...')
    return import('./Live2DComponent')
      .then((mod) => mod.default)
      .then((mod) => {
        console.log('Live2DComponent loaded successfully')
        return mod
      })
      .catch((err) => {
        console.error('Failed to load Live2DComponent:', err)
        throw err
      })
  },
  {
    ssr: false,
    loading: () => {
      console.log('Live2DComponent is loading...')
      return null
    },
  }
)

export default function Live2DViewer() {
  const [isMounted, setIsMounted] = useState(false)
  const [scriptLoadRetries, setScriptLoadRetries] = useState({
    cubismcore: 0,
    live2d: 0,
  })
  const [hasError, setHasError] = useState(false)
  const MAX_RETRIES = 3

  const isCubismCoreLoaded = homeStore((s) => s.isCubismCoreLoaded)
  const setIsCubismCoreLoaded = homeStore((s) => s.setIsCubismCoreLoaded)
  const isLive2dLoaded = homeStore((s) => s.isLive2dLoaded)
  const setIsLive2dLoaded = homeStore((s) => s.setIsLive2dLoaded)

  // スクリプトの再読み込み処理
  const retryLoadScript = (scriptName: 'cubismcore' | 'live2d') => {
    if (scriptLoadRetries[scriptName] < MAX_RETRIES) {
      setScriptLoadRetries((prev) => ({
        ...prev,
        [scriptName]: prev[scriptName] + 1,
      }))
      // 強制的に再読み込みするためにキーを変更
      return true
    }
    return false
  }

  useEffect(() => {
    console.log('Live2DViewer mounted')
    setIsMounted(true)
  }, [])

  useEffect(() => {
    if (hasError && scriptLoadRetries.cubismcore >= MAX_RETRIES) {
      toastStore.getState().addToast({
        message:
          'Live2D Cubism Coreが見つかりません。public/scripts/live2dcubismcore.min.js を配置してください。Live2D Inc.とのライセンス契約が必要です。',
        type: 'error',
        duration: 10000,
        tag: 'live2d-cubism-core-error',
      })
    }
  }, [hasError, scriptLoadRetries.cubismcore])

  if (!isMounted) {
    console.log('Live2DViewer not mounted yet')
    return null
  }

  console.log('Rendering Live2DViewer')
  return (
    <div className="fixed bottom-0 right-0 w-screen h-screen z-5">
      <Script
        key={`cubismcore-${scriptLoadRetries.cubismcore}`}
        src="/scripts/live2dcubismcore.min.js"
        strategy="afterInteractive"
        onLoad={() => {
          console.log('cubismcore loaded')
          setIsCubismCoreLoaded(true)
          setHasError(false)
        }}
        onError={() => {
          console.error('Failed to load cubism core')
          if (retryLoadScript('cubismcore')) {
            console.log('Retrying cubismcore load...')
          } else {
            console.error('Max retries reached for cubismcore')
            setHasError(true)
          }
        }}
      />
      {isCubismCoreLoaded && <Live2DComponent />}
      {hasError && scriptLoadRetries.cubismcore >= MAX_RETRIES && (
        <div className="absolute top-4 left-4 right-4 p-4 bg-red-100 border border-red-300 text-red-700 rounded-lg text-sm z-50">
          <div className="font-bold mb-2">Live2D Cubism Coreが見つかりません</div>
          <div className="mb-2">
            Live2Dを使用するには、以下のファイルが必要です：
          </div>
          <div className="mb-2 font-mono text-xs bg-white p-2 rounded">
            public/scripts/live2dcubismcore.min.js
          </div>
          <div className="text-xs">
            <div className="mb-1">
              Live2D Cubism SDKはLive2D Inc.とのライセンス契約が必要です。
            </div>
            <div>
              詳細は{' '}
              <a
                href="https://www.live2d.com/download/cubism-sdk/"
                target="_blank"
                rel="noopener noreferrer"
                className="underline"
              >
                Live2D公式サイト
              </a>
              をご確認ください。
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
