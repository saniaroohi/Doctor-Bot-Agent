import { useDownloadReport } from "@workspace/api-client-react";
import { Download, FileText, CheckCircle } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function Reports() {
  // eslint-disable-next-line @typescript-eslint/ban-ts-comment
  // @ts-ignore orval generated hook - enabled:false is valid at runtime
  const { data: report, isLoading, refetch, isFetching } = useDownloadReport({ query: { enabled: false } });

  const handleDownload = () => {
    refetch();
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div>
        <h1 className="text-3xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-primary to-accent">Health Reports</h1>
        <p className="text-muted-foreground">Generate and download your comprehensive health data</p>
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        <div className="glass-panel p-8 rounded-3xl relative overflow-hidden group border-primary/20">
          <div className="absolute top-0 right-0 w-64 h-64 bg-primary/10 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2" />
          
          <div className="relative z-10 space-y-6">
            <div className="w-16 h-16 rounded-2xl bg-primary/20 flex items-center justify-center neon-glow">
              <FileText className="w-8 h-8 text-primary" />
            </div>
            
            <div>
              <h2 className="text-2xl font-bold mb-2">Comprehensive Summary</h2>
              <p className="text-muted-foreground leading-relaxed">
                Generates a complete JSON payload containing your profile, vital logs, appointment history, and AI diagnostic chat sessions.
              </p>
            </div>

            <Button 
              onClick={handleDownload} 
              disabled={isFetching}
              className="bg-primary hover:bg-primary/90 text-primary-foreground rounded-full px-8 py-6 h-auto text-lg font-medium neon-glow w-full sm:w-auto"
            >
              <Download className="w-5 h-5 mr-2" />
              {isFetching ? "Generating..." : "Download Full Report"}
            </Button>
            
            {report && (
              <div className="mt-4 flex items-center gap-2 text-green-400 text-sm animate-in fade-in">
                <CheckCircle className="w-4 h-4" />
                Report generated successfully
                <a 
                  href={`data:text/json;charset=utf-8,${encodeURIComponent(JSON.stringify(report, null, 2))}`}
                  download={`health-report-${new Date().toISOString().split('T')[0]}.json`}
                  className="underline ml-2 text-white hover:text-primary transition-colors"
                >
                  Save File
                </a>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
