import { useState } from 'react';
import { Eye, EyeOff, ChevronDown, ChevronRight, Layers } from 'lucide-react';

interface Section {
  id: string;
  title: string;
  start: number;
  end: number;
}

interface BeforeAfterViewProps {
  beforeContent: string;
  afterContent: string;
  onBeforeChange: (content: string) => void;
  selectedNodeId: string | null;
  hoveredNodeId: string | null;
  sections: Section[];
}

export function BeforeAfterView({
  beforeContent,
  afterContent,
  onBeforeChange,
  selectedNodeId,
  hoveredNodeId,
  sections,
}: BeforeAfterViewProps) {
  const [showDiff, setShowDiff] = useState(true);
  const [showSectionHeaders, setShowSectionHeaders] = useState(true);
  const [collapsedSections, setCollapsedSections] = useState<Set<string>>(new Set());

  const toggleSection = (sectionId: string) => {
    setCollapsedSections(prev => {
      const next = new Set(prev);
      if (next.has(sectionId)) {
        next.delete(sectionId);
      } else {
        next.add(sectionId);
      }
      return next;
    });
  };

  // Generate inline diff markers
  const generateInlineDiff = () => {
    const beforeLines = beforeContent.split('\n');
    const afterLines = afterContent.split('\n');
    
    const beforeDiff: Array<{ content: string; type: 'unchanged' | 'removed' | 'changed' }> = [];
    const afterDiff: Array<{ content: string; type: 'unchanged' | 'added' | 'changed' }> = [];

    const maxLength = Math.max(beforeLines.length, afterLines.length);
    
    for (let i = 0; i < maxLength; i++) {
      const beforeLine = beforeLines[i];
      const afterLine = afterLines[i];

      if (beforeLine === afterLine) {
        beforeDiff.push({ content: beforeLine || '', type: 'unchanged' });
        afterDiff.push({ content: afterLine || '', type: 'unchanged' });
      } else {
        if (beforeLine !== undefined && afterLine !== undefined) {
          // Changed line
          beforeDiff.push({ content: beforeLine, type: 'changed' });
          afterDiff.push({ content: afterLine, type: 'changed' });
        } else if (beforeLine !== undefined) {
          // Removed line
          beforeDiff.push({ content: beforeLine, type: 'removed' });
          afterDiff.push({ content: '', type: 'unchanged' });
        } else if (afterLine !== undefined) {
          // Added line
          beforeDiff.push({ content: '', type: 'unchanged' });
          afterDiff.push({ content: afterLine, type: 'added' });
        }
      }
    }

    return { beforeDiff, afterDiff };
  };

  const { beforeDiff, afterDiff } = generateInlineDiff();

  // Split content into sections
  const getSectionContent = (content: string, section: Section) => {
    return content.substring(section.start, section.end);
  };

  // Handle inline edits to a section: splice edited text back into the full document
  const handleSectionEdit = (newSectionText: string, section: Section) => {
    const prefix = beforeContent.substring(0, section.start);
    const suffix = beforeContent.substring(section.end);
    const newFullContent = prefix + newSectionText + suffix;
    onBeforeChange(newFullContent);
  };

  const renderSectionedContent = (content: string, diff: any[], isPaneEditable: boolean) => {
    if (sections.length === 0 || !showSectionHeaders) {
      // Fallback: render full content without section headers
      if (showDiff) {
        return (
          <div className="font-mono text-sm">
            {diff.map((line, index) => (
              <div
                key={index}
                className={`px-4 py-0.5 ${
                  line.type === 'removed' || line.type === 'added'
                    ? line.type === 'removed'
                      ? 'bg-red-50/50'
                      : 'bg-green-50/50'
                    : line.type === 'changed'
                    ? isPaneEditable
                      ? 'bg-amber-50/50'
                      : 'bg-blue-50/50'
                    : ''
                }`}
              >
                <span className="whitespace-pre-wrap">{line.content || ' '}</span>
              </div>
            ))}
          </div>
        );
      } else {
        return isPaneEditable ? (
          <textarea
            value={content}
            onChange={(e) => onBeforeChange(e.target.value)}
            className="w-full h-full p-4 font-mono text-sm text-stone-900 bg-white resize-none focus:outline-none focus:ring-2 focus:ring-inset focus:ring-stone-400"
            spellCheck={false}
          />
        ) : (
          <pre className="p-4 font-mono text-sm text-stone-900 whitespace-pre-wrap">
            {content}
          </pre>
        );
      }
    }

    // Render sectioned content
    return (
      <div className="relative">
        {sections.map((section, sectionIndex) => {
          const isCollapsed = collapsedSections.has(section.id);
          const sectionContent = getSectionContent(content, section);
          const sectionLines = sectionContent.split('\n');

          return (
            <div key={section.id} className="border-b border-stone-200">
              <div className="sticky top-0 bg-stone-100 border-b border-stone-300 px-4 py-2 flex items-center gap-2 z-10">
                <button
                  onClick={() => toggleSection(section.id)}
                  className="flex items-center gap-1 text-sm text-stone-700 hover:text-stone-900 transition-colors"
                >
                  {isCollapsed ? (
                    <ChevronRight className="w-4 h-4" strokeWidth={1.5} />
                  ) : (
                    <ChevronDown className="w-4 h-4" strokeWidth={1.5} />
                  )}
                  <span className="font-medium">{section.title}</span>
                </button>
                <span className="text-xs text-stone-500">
                  {sectionLines.length} lines
                </span>
              </div>

              {!isCollapsed && (
                <div className="bg-white">
                          {showDiff ? (
                    isPaneEditable ? (
                      <div className="p-4">
                        <textarea
                          value={sectionContent}
                          onChange={(e) => handleSectionEdit(e.target.value, section)}
                          className="w-full p-2 font-mono text-sm text-stone-900 bg-white resize-none focus:outline-none border border-stone-200 rounded"
                          spellCheck={false}
                        />
                      </div>
                    ) : (
                      <div className="font-mono text-sm">
                        {sectionLines.map((line, lineIndex) => {
                          const globalLineIndex = content.substring(0, section.start).split('\n').length + lineIndex - 1;
                          const diffLine = diff[globalLineIndex];
                          if (!diffLine) return null;

                          return (
                            <div
                              key={lineIndex}
                              className={`px-4 py-0.5 ${
                                diffLine.type === 'removed' || diffLine.type === 'added'
                                  ? diffLine.type === 'removed'
                                    ? 'bg-red-50/50'
                                    : 'bg-green-50/50'
                                  : diffLine.type === 'changed'
                                  ? isPaneEditable
                                    ? 'bg-amber-50/50'
                                    : 'bg-blue-50/50'
                                  : ''
                              }`}
                            >
                              <span className="whitespace-pre-wrap">{diffLine.content || ' '}</span>
                            </div>
                          );
                        })}
                      </div>
                    )
                  ) : (
                    isPaneEditable ? (
                      <div className="p-4">
                        <textarea
                          value={sectionContent}
                          onChange={(e) => handleSectionEdit(e.target.value, section)}
                          className="w-full p-2 font-mono text-sm text-stone-900 bg-white resize-none focus:outline-none border border-stone-200 rounded"
                          spellCheck={false}
                        />
                      </div>
                    ) : (
                      <div className="p-4 font-mono text-sm text-stone-900 whitespace-pre-wrap">
                        {sectionContent}
                      </div>
                    )
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    );
  };

  return (
    <main className="flex-1 flex flex-col overflow-hidden bg-white border-l border-r border-stone-300">
      <div className="border-b border-stone-200 bg-white px-6 py-3 flex items-center justify-between">
        <div>
          <h2 className="text-stone-900">Transformation Workbench</h2>
          <p className="text-xs text-stone-500 mt-1">Edit source, preview changes</p>
        </div>
        
        <div className="flex items-center gap-4">
          <div className="flex items-center border border-stone-300 bg-white rounded overflow-hidden">
            <button
              onClick={() => setShowSectionHeaders(!showSectionHeaders)}
              className={`px-3 py-1.5 text-xs transition-colors ${
                showSectionHeaders
                  ? 'bg-stone-800 text-white'
                  : 'bg-white text-stone-700 hover:bg-stone-50'
              }`}
            >
              Sections
            </button>
            <button
              onClick={() => setShowSectionHeaders(!showSectionHeaders)}
              className={`px-3 py-1.5 text-xs border-l border-stone-300 transition-colors ${
                !showSectionHeaders
                  ? 'bg-stone-800 text-white'
                  : 'bg-white text-stone-700 hover:bg-stone-50'
              }`}
            >
              Continuous
            </button>
          </div>
          
          <div className="flex items-center border border-stone-300 bg-white rounded overflow-hidden">
            <button
              onClick={() => setShowDiff(true)}
              className={`px-3 py-1.5 text-xs transition-colors ${
                showDiff
                  ? 'bg-stone-800 text-white'
                  : 'bg-white text-stone-700 hover:bg-stone-50'
              }`}
            >
              Diff
            </button>
            <button
              onClick={() => setShowDiff(false)}
              className={`px-3 py-1.5 text-xs border-l border-stone-300 transition-colors ${
                !showDiff
                  ? 'bg-stone-800 text-white'
                  : 'bg-white text-stone-700 hover:bg-stone-50'
              }`}
            >
              Clean
            </button>
          </div>
        </div>
      </div>

      <div className="flex-1 flex overflow-hidden">
        <div className="flex-1 flex flex-col border-r border-stone-300 overflow-hidden">
          <div className="bg-stone-100 border-b border-stone-300 px-4 py-2">
            <h3 className="text-sm text-stone-700">Before (editable)</h3>
          </div>
          
          <div className="flex-1 overflow-y-auto bg-white">
            {renderSectionedContent(beforeContent, beforeDiff, true)}
          </div>
        </div>

        <div className="flex-1 flex flex-col overflow-hidden">
          <div className="bg-stone-100 border-b border-stone-300 px-4 py-2">
            <h3 className="text-sm text-stone-700">After (preview)</h3>
          </div>
          <div className="flex-1 overflow-y-auto bg-stone-50">
            {renderSectionedContent(afterContent, afterDiff, false)}
          </div>
        </div>
      </div>
    </main>
  );
}