import React from 'react'

export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props)
    this.state = { hasError: false, error: null }
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error }
  }

  componentDidCatch(error, errorInfo) {
    console.error('Unhandled UI Error caught by ErrorBoundary:', error, errorInfo)
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="grid min-h-screen place-items-center bg-[#0E0F0C] px-5 py-10 text-center text-[#F2F4EC]">
          <div className="max-w-md rounded-3xl border border-[#2E3228] bg-[#171914] p-8">
            <h2 className="mb-2 text-2xl font-black text-[#C6F432]">عفواً، حدث خطأ غير متوقع</h2>
            <p className="mb-6 text-sm text-[#9AA091]">
              Something unexpected occurred. Please refresh the page or return home.
            </p>
            <div className="flex justify-center gap-3">
              <button
                onClick={() => window.location.reload()}
                className="rounded-full bg-[#C6F432] px-6 py-2.5 font-bold text-[#0E0F0C] hover:opacity-90"
              >
                إعادة تحميل الصفحة
              </button>
              <button
                onClick={() => window.location.assign('/')}
                className="rounded-full border border-[#2E3228] px-5 py-2.5 text-sm font-semibold hover:border-[#C6F432]"
              >
                الرئيسية
              </button>
            </div>
          </div>
        </div>
      )
    }

    return this.props.children
  }
}
