"use client";

import React, { useState, useEffect, useRef, useCallback } from 'react';
import dynamic from 'next/dynamic';
import { useDropzone } from 'react-dropzone';
import { motion, AnimatePresence } from 'framer-motion';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { vscDarkPlus } from 'react-syntax-highlighter/dist/esm/styles/prism';
import { Bot, User, UploadCloud, Send, Loader, Copy, BarChart2, FileText, X } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

const ReactECharts = dynamic(() => import('echarts-for-react'), {
  ssr: false,
});

// --- 数据模型定义 (增加 unit 字段) ---
interface Step {
  thought?: string;
  action?: string;
  action_input?: { code?: string; answer?: string };
  observation?: string;
}

interface ChartData {
  type: string;
  title: string;
  data: any[];
  unit?: string; // 新增单位字段
}

interface BackendResponse {
  intermediate_steps: Step[];
  charts: ChartData[];
  final_answer: string | null;
  error?: string;
}

type MessageType = 'user' | 'bot' | 'thought' | 'code' | 'observation' | 'final-answer' | 'file-info' | 'error';

interface Message {
  id: string;
  type: MessageType;
  content: string;
  codeLanguage?: string;
}

const getUniqueId = () => `id_${new Date().getTime()}_${Math.random()}`;

export default function HomePage() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [charts, setCharts] = useState<ChartData[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);
  const scrollAreaRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setMessages([
      {
        id: getUniqueId(),
        type: 'bot',
        content: '欢迎使用智能数据分析助手～\n请上传您的数据集（如CSV/Excel），或直接输入分析指令。',
      },
    ]);
  }, []);

  useEffect(() => {
    if (scrollAreaRef.current) {
      scrollAreaRef.current.scrollTop = scrollAreaRef.current.scrollHeight;
    }
  }, [messages, charts, loading]);

  const handleRemoveFile = () => {
    setUploadedFile(null);
    setMessages(prev => [
      ...prev,
      {
        id: getUniqueId(),
        type: 'bot',
        content: '文件已移除。您可以上传新文件或直接输入指令。',
      },
    ]);
  };

  const onDrop = useCallback((acceptedFiles: File[]) => {
    const file = acceptedFiles[0];
    const messageType = uploadedFile ? '文件已替换' : '文件已接收';
    setUploadedFile(file);
    setMessages(prev => [
      ...prev,
      {
        id: getUniqueId(),
        type: 'file-info',
        content: `${messageType}: **${file.name}**\n现在，请输入您的分析指令。`,
      },
    ]);
  }, [uploadedFile]); // 依赖 uploadedFile 以正确显示 "替换" 或 "接收"

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    multiple: false,
    accept: {
      'text/csv': ['.csv'],
      'application/vnd.ms-excel': ['.xls'],
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': ['.xlsx'],
    },
  });

  const handleResponse = (result: BackendResponse) => {
    const newMessages: Message[] = [];
    const newCharts: ChartData[] = [];

    if (result.error) {
      newMessages.push({ id: getUniqueId(), type: 'error', content: `处理时发生错误: ${result.error}` });
    }
    if (result.intermediate_steps) {
        result.intermediate_steps.forEach((step) => {
        if (step.thought) {
            newMessages.push({ id: getUniqueId(), type: 'thought', content: step.thought });
        }
        if (step.action_input?.code) {
            newMessages.push({ id: getUniqueId(), type: 'code', content: step.action_input.code, codeLanguage: 'python' });
        }
        if (step.observation) {
            newMessages.push({ id: getUniqueId(), type: 'observation', content: step.observation });
        }
      });
    }
    if (result.charts && result.charts.length > 0) {
      newCharts.push(...result.charts);
    }
    if (result.final_answer) {
      newMessages.push({ id: getUniqueId(), type: 'final-answer', content: result.final_answer });
    }

    setMessages(prev => [...prev, ...newMessages]);
    setCharts(prev => [...prev, ...newCharts]);
  };
  
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || loading) return;

    const userMessage: Message = { id: getUniqueId(), type: 'user', content: input };
    setMessages(prev => [...prev, userMessage]);
    setInput('');
    setLoading(true);
    setCharts([]);

    const formData = new FormData();
    formData.append('instruction', input);
    if (uploadedFile) {
      formData.append('file', uploadedFile);
    }

    try {
      const response = await fetch('http://localhost:8000/api/process', {
        method: 'POST',
        body: formData,
      });
      const result: BackendResponse = await response.json();
      handleResponse(result);
    } catch (err: any) {
        handleResponse({ error: err.message || "未知网络错误", intermediate_steps: [], charts: [], final_answer: null });
    } finally {
      setLoading(false);
    }
  };

  const renderMessageContent = (msg: Message) => {
    const titleMapping: Record<MessageType, string> = {
        'user': '您的指令',
        'bot': '智能助手',
        'thought': '思考',
        'code': '生成代码',
        'observation': '观察结果',
        'final-answer': '最终结论',
        'file-info': '文件信息',
        'error': '错误'
    };

    const iconMapping: Record<MessageType, React.ReactNode> = {
        'user': <User className="w-5 h-5" />,
        'bot': <Bot className="w-5 h-5 text-indigo-400" />,
        'thought': <Bot className="w-5 h-5 text-indigo-400" />,
        'code': <Bot className="w-5 h-5 text-indigo-400" />,
        'observation': <Bot className="w-5 h-5 text-indigo-400" />,
        'final-answer': <Bot className="w-5 h-5 text-indigo-400" />,
        'file-info': <Bot className="w-5 h-5 text-indigo-400" />,
        'error': <Bot className="w-5 h-5 text-red-500" />
    };

    const isUser = msg.type === 'user';
    const alignment = isUser ? 'items-end' : 'items-start';
    const bubbleColor = isUser
      ? 'bg-indigo-500 text-white'
      : 'bg-slate-700/50 backdrop-blur-sm';
    
    return (
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        className={`flex flex-col w-full max-w-2xl mx-auto space-y-2 ${alignment}`}
      >
        <div className="flex items-center space-x-2">
            {!isUser && iconMapping[msg.type]}
            <span className="font-bold text-slate-400">{titleMapping[msg.type]}</span>
            {isUser && iconMapping[msg.type]}
        </div>
        {msg.type === 'code' ? (
          <CodeBlock code={msg.content} language={msg.codeLanguage || 'python'} />
        ) : (
          <div className={`px-4 py-3 rounded-2xl ${bubbleColor}`}>
             <div dangerouslySetInnerHTML={{ __html: msg.content.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>').replace(/\n/g, '<br />') }} />
          </div>
        )}
      </motion.div>
    );
  };

  return (
    <div className="flex flex-col h-screen bg-slate-900 text-slate-100 font-sans">
      <header className="p-4 border-b border-slate-700/50 text-center shadow-lg">
        <h1 className="text-2xl font-bold bg-gradient-to-r from-indigo-400 to-cyan-400 bg-clip-text text-transparent">
          智能数据分析助手
        </h1>
      </header>

      <main ref={scrollAreaRef} className="flex-1 overflow-y-auto p-4 md:p-6 space-y-8">
        <AnimatePresence>
            {messages.map(msg => (
                <div key={msg.id}>{renderMessageContent(msg)}</div>
            ))}
        </AnimatePresence>
        
        {loading && <LoadingIndicator />}

        {charts.length > 0 && (
          <div id="charts-section" className="w-full flex flex-col items-center gap-8 mt-4">
            {charts.map((chart, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.5 }}
                className="w-full max-w-3xl"
              >
                <Card>
                  <CardHeader>
                    <CardTitle>
                        <BarChart2 className="w-5 h-5 text-indigo-400" />
                        {chart.title}
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <ChartRenderer chartData={chart} />
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>
        )}
      </main>

      <footer className="p-4 md:p-6 border-t border-slate-700/50 bg-slate-900/80 backdrop-blur-sm">
        <div className="max-w-3xl mx-auto">
          {/* --- 文件上传区域UI更新 --- */}
          {uploadedFile ? (
            <div className="flex items-center justify-between p-3 bg-slate-800/50 border border-slate-700 rounded-lg mb-4">
                <div className="flex items-center gap-3">
                    <FileText className="w-6 h-6 text-green-400" />
                    <span className="font-medium text-slate-300">{uploadedFile.name}</span>
                </div>
                <button onClick={handleRemoveFile} title="移除文件" className="p-1 rounded-full hover:bg-slate-700">
                    <X className="w-5 h-5 text-slate-400" />
                </button>
            </div>
          ) : (
             <div {...getRootProps()} className={`flex flex-col items-center justify-center p-6 mb-4 border-2 border-dashed rounded-xl cursor-pointer transition-colors ${isDragActive ? 'border-indigo-400 bg-slate-700/50' : 'border-slate-600 hover:border-indigo-500 hover:bg-slate-800/50'}`}>
                <input {...getInputProps()} />
                <UploadCloud className="w-8 h-8 text-slate-400 mb-2" />
                <p className="text-slate-400">拖拽文件到这里，或点击选择</p>
                <p className="text-xs text-slate-500 mt-1">支持 CSV, XLS, XLSX</p>
            </div>
          )}
          <form onSubmit={handleSubmit} className="flex items-center gap-4">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="请输入分析指令..."
              className="flex-1 p-3 bg-slate-800 border border-slate-700 rounded-full focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all"
              disabled={loading}
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              className="p-3 bg-indigo-600 rounded-full text-white hover:bg-indigo-500 disabled:bg-slate-600 disabled:cursor-not-allowed transition-all transform hover:scale-110"
            >
              {loading ? <Loader className="w-6 h-6 animate-spin" /> : <Send className="w-6 h-6" />}
            </button>
          </form>
        </div>
      </footer>
    </div>
  );
}

const CodeBlock: React.FC<{ code: string; language: string }> = ({ code, language }) => {
    const [isCopied, setIsCopied] = useState(false);
    const handleCopy = () => {
        navigator.clipboard.writeText(code);
        setIsCopied(true);
        setTimeout(() => setIsCopied(false), 2000);
    };

    return (
        <div className="relative w-full max-w-2xl bg-[#1e1e1e] rounded-xl overflow-hidden shadow-lg">
        <button
            onClick={handleCopy}
            title="复制"
            className="absolute top-2 right-2 p-1.5 bg-slate-700/50 rounded-md hover:bg-slate-600 transition-colors"
        >
            {isCopied ? <Copy className="w-4 h-4 text-green-400" /> : <Copy className="w-4 h-4 text-slate-400" />}
        </button>
        <SyntaxHighlighter language={language} style={vscDarkPlus} customStyle={{ margin: 0, padding: '1.25rem' }} showLineNumbers>
            {code}
        </SyntaxHighlighter>
        </div>
    );
};

const LoadingIndicator: React.FC = () => (
    <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className="flex justify-start items-center gap-2 max-w-2xl mx-auto p-4"
    >
        <Bot className="w-5 h-5 text-indigo-400" />
        <span className="font-bold text-slate-400">智能助手</span>
        <Loader className="w-5 h-5 text-indigo-400 animate-spin" />
    </motion.div>
);

// --- ChartRenderer 更新以显示单位 ---
const ChartRenderer: React.FC<{ chartData: ChartData }> = ({ chartData }) => {
    if (!chartData || !chartData.data || chartData.data.length === 0) {
        return <div className="text-red-500">图表数据无效或为空</div>;
    }

    const getOption = () => {
        const keys = Object.keys(chartData.data[0] || {});
        const categoryKey = keys[0];
        const valueKey = keys[1];
        const unit = chartData.unit || '';

        const baseOption = {
            title: { text: chartData.title, left: 'center', textStyle: { color: '#e2e8f0' } },
            tooltip: { trigger: 'item' },
            legend: { top: 'bottom', textStyle: { color: '#94a3b8' } },
            grid: {
                left: '3%',
                right: '4%',
                bottom: '10%',
                containLabel: true
            },
        };

        switch (chartData.type) {
            case 'pie':
                return {
                    ...baseOption,
                    tooltip: { trigger: 'item', formatter: `{b} : {c} ${unit} ({d}%)` },
                    series: [{
                        name: chartData.title,
                        type: 'pie',
                        radius: '60%',
                        data: chartData.data.map(item => ({
                            value: item[valueKey],
                            name: item[categoryKey]
                        })),
                        emphasis: { itemStyle: { shadowBlur: 10, shadowOffsetX: 0, shadowColor: 'rgba(0, 0, 0, 0.5)' } }
                    }]
                };
            case 'bar':
                 return {
                    ...baseOption,
                    tooltip: { trigger: 'axis', valueFormatter: (value: number) => `${value} ${unit}` },
                    legend: { data:[valueKey], ...baseOption.legend },
                    xAxis: { type: 'category', data: chartData.data.map(item => item[categoryKey]), axisLabel: { color: '#94a3b8' } },
                    yAxis: { type: 'value', axisLabel: { formatter: `{value} ${unit}`, color: '#94a3b8' } },
                    series: [{ name: valueKey, type: 'bar', data: chartData.data.map(item => item[valueKey]) }]
                };
            case 'line':
                return {
                    ...baseOption,
                    tooltip: { trigger: 'axis', valueFormatter: (value: number) => `${value} ${unit}` },
                    legend: { data:[valueKey], ...baseOption.legend },
                    xAxis: { type: 'category', data: chartData.data.map(item => item[categoryKey]), axisLabel: { color: '#94a3b8' } },
                    yAxis: { type: 'value', axisLabel: { formatter: `{value} ${unit}`, color: '#94a3b8' } },
                    series: [{ name: valueKey, type: 'line', smooth: true, data: chartData.data.map(item => item[valueKey]) }]
                };
            default:
                return { title: { text: '未支持的图表类型', ...baseOption.title }};
        }
    };
    
    try {
        const option = getOption();
        return <ReactECharts option={option} style={{ height: '400px', width: '100%' }} theme="dark" />;
    } catch (error) {
        console.error("图表渲染失败:", error);
        return <div className="text-red-500 p-4 bg-red-900/20 rounded-md">图表渲染失败，请检查数据格式。</div>;
    }
};

