import java.io.*;
import java.lang.reflect.*;
import java.net.*;

/** Compiles a student's program with ECJ and runs Main.main with stdout captured.
 *  args: [sourceFile, outDir, resultFile]. Result file: "COMPILE_ERROR\n..." | "OUTPUT\n..." | "TIMEOUT\n..." */
public class Grader {
    public static void main(String[] a) throws Exception {
        String src = a[0], outDir = a[1], resFile = a[2];
        new File(outDir).mkdirs();
        StringWriter ew = new StringWriter();
        PrintWriter pw = new PrintWriter(ew);
        boolean ok = org.eclipse.jdt.core.compiler.batch.BatchCompiler.compile(
            new String[]{"-1.8", "-nowarn", "-proc:none", "-encoding", "UTF-8", "-d", outDir, src}, pw, pw, null);
        PrintStream res = new PrintStream(new FileOutputStream(resFile), true, "UTF-8");
        if (!ok) { res.println("COMPILE_ERROR"); res.print(ew.toString()); res.close(); return; }
        final ByteArrayOutputStream bo = new ByteArrayOutputStream();
        final PrintStream ps = new PrintStream(bo, true, "UTF-8");
        PrintStream oldOut = System.out, oldErr = System.err;
        System.setOut(ps); System.setErr(ps);
        final URLClassLoader cl = new URLClassLoader(new URL[]{new File(outDir + "/").toURI().toURL()}, Grader.class.getClassLoader());
        Thread t = new Thread(new Runnable() { public void run() {
            try {
                Class<?> c = cl.loadClass("Main");
                Method m = c.getDeclaredMethod("main", String[].class);
                m.setAccessible(true);
                m.invoke(null, (Object) new String[0]);
            } catch (InvocationTargetException e) { e.getCause().printStackTrace(ps); }
            catch (Throwable e) { e.printStackTrace(ps); }
        }});
        t.setDaemon(true);
        t.start();
        t.join(8000);
        System.setOut(oldOut); System.setErr(oldErr);
        if (t.isAlive()) { res.println("TIMEOUT"); res.print(bo.toString("UTF-8")); res.close(); return; }
        res.println("OUTPUT"); res.print(bo.toString("UTF-8")); res.close();
    }
}
