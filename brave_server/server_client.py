# coding=utf-8
import os
import shutil
import importlib, sys

importlib.reload(sys)

print(sys.getdefaultencoding())
importlib.reload(sys)  # 就是这么坑爹,否则下面会报错


curPath = os.getcwd()

#服务端路径
serverPath = curPath + "/app/data/"
clientPath = curPath + "/../brave_client/assets/Script/data/"

def listdir(path, list_name, suffix, pathLen):
    for file in os.listdir(path):
        file_path = os.path.join(path, file)
        if os.path.isdir(file_path):
            list_name.append(file_path[pathLen:])
            listdir(file_path, list_name, suffix, pathLen)
        else:
            name, suf = os.path.splitext(file_path)
            if suf == suffix:
                list_name.append(file_path[pathLen:])

def delFiles(dir, suffix):
     for root, directory, files in os.walk(dir):  # =>当前根,根下目录,目录下的文件
        for filename in files:
            name, suf = os.path.splitext(filename)
            if suf == suffix:
                os.remove(os.path.join(root, filename))


#宏定义
def copy_not_change(path, suffix):
    serverScriptPath = serverPath + path
    clientScriptPath = clientPath + path
    #删除旧文件
    if os.path.exists(clientScriptPath):
        delFiles(clientScriptPath, suffix)
    else:
        os.mkdir(clientScriptPath)

    #开始拷贝
    filenames = []
    defs = listdir(serverScriptPath, filenames, suffix, len(serverScriptPath) + 1)
    for fname in filenames:
        if os.path.isdir(serverScriptPath + "/" + fname):
            if not os.path.exists(clientScriptPath + "/" + fname):
                os.mkdir(clientScriptPath + "/" + fname)
        else:
            shutil.copyfile(serverScriptPath + "/" + fname, clientScriptPath + "/" + fname)

copy_not_change("defs", ".ts")


#数据结构
def copy_files(path):
    clientScriptPath = clientPath + path
    if os.path.exists(clientScriptPath):
        delFiles(clientScriptPath, ".ts")
    else:
        os.mkdir(clientScriptPath)

    serverScriptPath = serverPath + path

    filenames = []
    defs = listdir(serverScriptPath, filenames, ".ts", len(serverScriptPath) + 1)
    for fname in filenames:
        f = open(serverScriptPath + "/" + fname, 'r', encoding = 'utf-8')             # 返回一个文件对象  
        f2 = open(clientScriptPath + "/" + fname, 'w', encoding = 'utf-8')
        line = f.readline()             # 调用文件的 readline()方法  
        inEnum = False

        imports = []
        contents = ""
        defCount = 0

        while line:
            if line.find("client-export-end") >= 0:
                contents += "\n}\n"
                break

            #宏定义中
            if line.find("#ifdef") >= 0:
                defCount = defCount + 1
            justOut = False
            if line.find("#endif") >= 0:
                defCount = defCount - 1
                justOut = True
            if justOut or defCount > 0:
                line = f.readline()
                continue

            #开始导出逻辑
            if line.find("import ") >= 0:
                # line = line.replace("/excel/", "/client/")
                line = line.replace("../utils/", "../../utils/")
                imports.append(line)
                line = f.readline()
                continue
           
            if inEnum:
                if line.find("}") >= 0:
                    inEnum = False
            else:
                if line.find("const enum E_DB") >= 0:
                    inEnum = True
                else:
                    #修正配置文件路径
                    line = line.replace("getLogger('sd')", "console")
                    line = line.replace("/excel/", "/client/")
                    line = line.replace("../utils/", "../../utils/")
                    #修正log输出函数
                    loggerIdx = line.find("getLogger(")
                    if loggerIdx >= 0:
                        endIdx = line.find(")")
                        line = line[:loggerIdx] + "console" + line[(endIdx + 1):]

                    contents += line
            line = f.readline()

        f.close()
        for il in imports:
            idx1 = il.find("{")
            if idx1 >= 0:
                idx2 = il.find("}")
                if idx2 >= 0:
                    ils = il[idx1 + 1:idx2].split(",")
                    needs =[]
                    for il2 in ils:
                        fil2 = il2.strip()
                        useInContent = False
                        findIdx = -1
                        while True:
                            findIdx = contents.find(fil2, findIdx + 1)
                            if findIdx < 0:
                                break
                            prevContent = contents[findIdx - 1: findIdx]
                            nextContent = contents[findIdx + len(fil2): findIdx + len(fil2) + 1]
                            if (prevContent.isalpha() or prevContent.isdigit()) or (nextContent.isalpha() or nextContent.isdigit()):
                                continue
                            useInContent = True
                            break

                        if useInContent:
                            needs.append(fil2)

                    if len(needs) > 0:
                        ilv = il[0:idx1 + 1] + " "
                        first = True
                        for n in needs:
                            if not first:
                                ilv += ", "
                            ilv += n
                            first = False
                        ilv += " " + il[idx2:]
                        f2.write(ilv)
        f2.write(contents)
        f2.close()


copy_files("server")
copy_files("excel_extend")