# coding=utf-8
import os
import shutil
import importlib
import sys

importlib.reload(sys)
importlib.reload(sys)  # 就是这么坑爹,否则下面会报错

#删除文件
def delFiles(dir, suffix):
     for root, directory, files in os.walk(dir):  # =>当前根,根下目录,目录下的文件
        for filename in files:
            name, suf = os.path.splitext(filename)
            if suf == suffix:
                os.remove(os.path.join(root, filename))


exportFinalUpdate = False
exportUseIndex = False
curPath = os.getcwd()

# 服务端路径
serverPath = curPath + "/../app/data/struct/"
if os.path.exists(serverPath):
    shutil.rmtree(serverPath)
os.mkdir(serverPath)

clientPath = curPath + "/../../brave_client/assets/Script/data/struct/"
if os.path.exists(clientPath):
    delFiles(clientPath, ".ts")
else:
    os.mkdir(clientPath)


# 最后位置
def find_last(string, str):
    last_position = -1
    while True:
        position = string.find(str, last_position+1)
        if position == -1:
            return last_position
        last_position = position

# 获取类名


def get_class_name(strv):
    vs = strv.strip().split("_")
    v = ""
    for i in range(0, len(vs)):
        v += vs[i][0:1].upper() + vs[i][1:]
        # v += vs[i].capitalize()
    return v

# end get_class_name

def get_class_desc(strv):
    v = strv.strip().replace("\t", "").replace(" ", "").replace("-ignore-", "")
    return v

# end get_class_name


def is_class_ignore_methond(strv):
    return strv.find("-ignore-") >= 0

# end get_class_ignore_methond


# 获取属性名
def get_property_name(strv):
    vs = strv.strip().split("_")
    v = vs[0]
    for i in range(1, len(vs)):
        v += vs[i][0:1].upper() + vs[i][1:]
    return v

# end get_property_name


# 是普通类型
def is_normal_type(typeInfo):
    if (typeInfo == "int8"
        or typeInfo == "uint8"
        or typeInfo == "int16"
        or typeInfo == "uint16"
        or typeInfo == "int32"
        or typeInfo == "uint32"
        or typeInfo == "long"
        or typeInfo == "ulong"
        or typeInfo == "bool"
        or typeInfo == "string"):
        return True
    else:
        return False
# is_normal_type


# 简单类型描述
def get_normal_type_desc(typeInfo):
    if typeInfo == "string":
        return "string"

    if typeInfo == "bool":
        return "boolean"

    return "number"

# get_normal_type_desc


# 简单类型默认值
def get_normal_type_default_value(desc):
    if desc == "number":
        return "0"
    if desc == "string":
        return "''"
    if desc == "boolean":
        return "false"

# get_normal_type_default_value


# 简单类型默认值
def is_ts_normal_type(typeInfo):
    if (typeInfo == "number"
        or typeInfo == "string"
        or typeInfo == "boolean"):
        return True
    else:
        return False

# is_ts_normal_type


# 获取属性
def process_attribute(strv, propertyList):
    idx = strv.find(";")

    # 注释
    tip = strv[idx + 1:].strip()
    if len(tip) > 0:
        tipIdx = tip.find("//")
        if tipIdx >= 0:
            tip = tip[tipIdx + 2:]

    # 类型和属性名
    strv2 = strv[:idx]
    idx = find_last(strv2, " ")
    idx2 = find_last(strv2, "\t")
    if idx2 > idx:
        idx = idx2
    typeInfo = strv2[:idx].strip().lower()
    initPropertyName = strv2[idx:].strip()
    propertyName = get_property_name(initPropertyName)

    # print(strv2 + "  :::::  " + typeInfo + " -> " + propertyName)

    # 处理属性类型
    # typeList 0-(0-单元素，1-map, 2-list); 1-(0-常规，1-自定义类型)；2-map key 或者 常规类型；3-map value
    typeList = []
    while True:
        # 常规类型
        if is_normal_type(typeInfo):
            typeList = [0, 0, typeInfo]
            break

        # map
        idx1 = typeInfo.find("map<")
        idx2 = typeInfo.find(">")
        if idx1 >= 0 and idx2 >= 0:
            vs = typeInfo[idx1 + len("map<"):idx2].split(",")
            k = vs[0].strip()
            v = vs[1].strip()
            if not is_normal_type(k):
                print("type error: " + typeInfo)
                return
            if is_normal_type(v):
                typeList = [1, 0, k, v]
            else:
                typeList = [1, 1, k, v]
            break

        # list
        idx1 = typeInfo.find("list<")
        idx2 = typeInfo.find(">")
        if idx1 >= 0 and idx2 >= 0:
            k = typeInfo[idx1 + len("list<"):idx2].strip()
            if is_normal_type(k):
                typeList = [2, 0, k]
            else:
                typeList = [2, 1, k]
            break

        # 自定义类型
        typeList = [0, 1, typeInfo]
        break
      #  print("type error: " + typeInfo + " -> " + propertyName)

    # 放置到列表
    propertyList.append([typeList, propertyName, tip, initPropertyName])

# end process_attribute


# 写结构体
def write_class(className, propertyList, classDesc, forServer):

    myClassName = get_class_name(className)
    myClassTrueDesc = get_class_desc(classDesc)

    filePath = ""
    if forServer:
        filePath = serverPath
    else:
        filePath = clientPath
        haveClientEnum = False
        for i in range(0, len(propertyList)):
            propertyv = propertyList[i]
            tipStr = propertyv[2]
            needInClient = tipStr[0:1] != "-"
            if needInClient:
                haveClientEnum = True
                break
        if not haveClientEnum:
            return

    classFile = open(filePath + myClassName + ".ts", 'w', encoding='utf-8')

    enumName = myClassName
    enumInfo = "/**" + myClassTrueDesc + "属性枚举*/\n"
    enumInfo += "export const enum E_" + enumName + " {\n"

    classInfo = "/**" + myClassTrueDesc + "*/\n"
    classInfo += "export class " + myClassName + " {\n"
    if not forServer:
        classInfo += "\t/**事件ID*/\n"
        classInfo += "\tpublic static readonly EVENT_ID = 'STRUCT_DATA_" + className.upper() + "_EVENT_ID';\n"
        classInfo += "\t/**整体更新事件ID（部分只需要监听整体变化）*/\n"
        classInfo += "\tpublic static readonly TOTAL_EVENT_ID = 'STRUCT_DATA_" + className.upper() + "_TOTAL_EVENT_ID';\n"
    classInfo += "\t/**缓存池*/\n"
    classInfo += "\tprivate static POOL: " + myClassName + "[] = [];\n"
    classInfo += "\n\t/**创建入口*/\n"
    classInfo += "\tpublic static create(json?: string): " + myClassName + " {\n"
    classInfo += "\t\tconst c = this.POOL.pop() || new " + myClassName + "();\n"
    classInfo += "\t\tc._destroyed = false;\n"
    if exportUseIndex:
        classInfo += "\t\tc._useIndex++;\n"
    classInfo += "\t\tc.resetProperty();\n"
    classInfo += "\t\tif (json) {\n"
    classInfo += "\t\t\tc.parse(json);\n"
    classInfo += "\t\t}\n"
    classInfo += "\t\treturn c;\n"
    classInfo += "\t}\n\n\n"

    classInfo += "\t/**已释放*/\n\tprotected _destroyed = false;\n"
    if exportUseIndex:
        classInfo += "\t/**使用次数*/\n\tprotected _useIndex = 0;\n\n"
    
    #默认函数
    
    getUpdateInfoMethond = "\n\n\t/**获取更新统计*/\n"
    getUpdateInfoMethond += "\tpublic getUpdateInfo(noExistCreate = true): StructUpdateInfo {\n"
    getUpdateInfoMethond += "\t\tif (!this._sui && noExistCreate) {\n"
    getUpdateInfoMethond += "\t\t\tthis._sui = StructUpdateInfo.create();\n"
    getUpdateInfoMethond += "\t\t}\n"
    getUpdateInfoMethond += "\t\treturn this._sui;\n\t}\n"

    clearUpdateInfoMethond = "\n\n\t/**清空更新统计*/\n"
    clearUpdateInfoMethond += "\tpublic clearUpdateInfo(): void {\n"
    clearUpdateInfoMethond += "\t\tif (this._sui) {\n"
    clearUpdateInfoMethond += "\t\t\tthis._sui.destroy();\n"
    clearUpdateInfoMethond += "\t\t\tthis._sui = null;\n"
    clearUpdateInfoMethond += "\t\t}\n"
    clearUpdateInfoMethond += "\t}\n"

    importInfo = ""
    needMathUtils = False
    if forServer and exportFinalUpdate:
        importInfo +=  "import { StructUpdateInfo } from '../../utils/StructUpdateInfo';\n"
    

    #更新
    getFinalUpdateInfo = "\n\n\t/**获取更新结果*/\n"
    getFinalUpdateInfo += "\tpublic getFinalUpdate(): string {\n"
    getFinalUpdateInfo += "\t\tconst info = this.getUpdateInfo(false);\n\t\tif (!info) {\n\t\t\treturn null;\n\t\t}\n"
    getFinalUpdateInfo += "\t\tconst us = info.updateInfos;\n\t\tif (us.length === 0) {\n\t\t\treturn null;\n\t\t}\n"
    getFinalUpdateInfo += "\n\t\tconst updates: any[] = [];\n"          #[];
    getFinalUpdateInfo += "\n\t\tfor (let i = 0, len = us.length; i < len; i += 3) {\n"
    getFinalUpdateInfo += "\t\t\tconst idx = us[i];\n"

    getCompareInfoMethond = "\n\n\t/**比对不一致结果*/\n"
    getCompareInfoMethond += "\tpublic getCompareInfo(other: " + myClassName + "): string {\n"
    getCompareInfoMethond += "\t\tif (!other) {\n\t\t\treturn null;\n\t\t}\n"
    getCompareInfoMethond += "\n\t\tconst updates: any[] = [];\n\n"         #[];

    processUpdateMethond = "\n\n\t/**处理更新*/\n"
    processUpdateMethond += "\tpublic processUpdate(jsonv: string): void {\n"
    processUpdateMethond += "\t\tif (!jsonv) {\n\t\t\treturn;\n\t\t}\n"
    processUpdateMethond += "\n\t\tconst eventID = " + myClassName + ".EVENT_ID;\n"
    processUpdateMethond += "\t\tconst us = JSON.parse(jsonv);\n"
    processUpdateMethond += "\n\t\tfor (let i = 0, len = us.length; i < len;) {\n"
    processUpdateMethond += "\t\t\tconst idx = us[i];\n"
   
    #范型设取值
    setvMethond = "\n\n\t/**通过枚举设置值*/\n"
    setvMethond += "\tpublic setV(k: E_" + enumName + ", v: any): void {\n"
    setvMethond += "\t\tswitch (k) {\n"

    getvMethond = "\n\n\t/**通过枚举获取值*/\n"
    getvMethond += "\tpublic getV(k: E_" + enumName + "): any {\n"
    getvMethond += "\t\tswitch (k) {\n"

    #释放
    destroyMethond = "\n\n\t/**释放*/\n"
    destroyMethond += "\tpublic destroy(): void {\n"
    destroyMethond += "\t\tif (this._destroyed) {\n"
    destroyMethond += "\t\t\treturn;\n"
    destroyMethond += "\t\t}\n"
    destroyMethond += "\t\tthis._destroyed = true;\n"

    destroyMethond += "\t\tthis.resetProperty(true);\n"
    destroyMethond += "\t\tif (" + myClassName + ".POOL.indexOf(this) === -1) {\n"
    destroyMethond += "\t\t\t" + myClassName + ".POOL.push(this);\n"
    destroyMethond += "\t\t}\n"
    destroyMethond += "\t}\n"

    #拷贝
    cloneMethond = "\n\n\t/**克隆*/\n"
    cloneMethond += "\tpublic clone(): "+ myClassName + " {\n"
    cloneMethond += "\t\tconst byte = Byte.createFromPool();\n"
    cloneMethond += "\t\tthis.toBytes(byte);\n"
    cloneMethond += "\t\tbyte.pos = 0;\n"
    cloneMethond += "\t\tconst clonev = " + myClassName + ".create().fromBytes(byte);\n"
    cloneMethond += "\t\tByte.recoverToPool(byte);\n"
    cloneMethond += "\t\treturn clonev;\n"
    cloneMethond += "\t}\n"

    #序列化
    resetPropertyMethond = "\t/**初始化*/\n"
    resetPropertyMethond += "\tpublic resetProperty(fromDestroy = false): void {\n"
    if forServer and exportFinalUpdate:
        resetPropertyMethond += "\t\tthis.clearUpdateInfo();\n"

    stringifyMethond = "\t/**序列化*/\n"
    stringifyMethond += "\tpublic stringify(toString: boolean): string | any {\n"
    stringifyMethond += "\t\tconst json: any = {};\n"

    parseMethond = "\t/**反序列化*/\n"
    parseMethond += "\tpublic parse(jsonv: string | any): this {\n"
    parseMethond += "\t\tthis.resetProperty();\n"
    parseMethond += "\t\tif (!jsonv) {\n\t\t\treturn this;\n\t\t}\n"
    parseMethond += "\t\tconst json = typeof (jsonv) === 'string' ? JSON.parse(jsonv) : jsonv;\n"

    toBytesMethond = "\t/**序列化-二进制*/\n"
    toBytesMethond += "\tpublic toBytes(byte: Byte): void {\n"
    toBytesMethond += "\t\tif (!byte) {\n\t\t\treturn;\n\t\t}\n"

    fromBytesMethond = "\t/**反序列化-二进制*/\n"
    fromBytesMethond += "\tpublic fromBytes(byte: Byte): this {\n"
    fromBytesMethond += "\t\tthis.resetProperty();\n"
    fromBytesMethond += "\t\tif (!byte) {\n\t\t\treturn;\n\t\t}\n"
    
    #已引用信息
    classImported = []
    methondInfo = "\n\n\t/**构建函数-私有，防止外部创建*/\n"
    methondInfo += "\tprivate constructor() {\n"
    # methondInfo += "\t\tthis.resetProperty();\n"
    methondInfo += "\t}\n"

    methondInfo += destroyMethond

    if exportUseIndex:
        methondInfo += "\n\n\t/**是否为本轮使用数据*/\n"
        methondInfo += "\tpublic isCurUseIndex(idx: number): boolean {\n"
        methondInfo += "\t\treturn idx === this._useIndex;\n\t}\n"

    # typeList 0-(0-单元素，1-map, 2-list); 1-(0-常规，1-自定义类型)；2-map key 或者 常规类型；3-map value
    for i in range(0, len(propertyList)):
        propertyv = propertyList[i]
        tipStr = propertyv[2]
        needInClient = tipStr[0:1] != "-"
        if not needInClient:
            tipStr = tipStr[1:]

        #不需要的直接跳过
        if (not needInClient) and (not forServer):
            continue

        needSnapshot = tipStr[0:1] == "+"
        if needSnapshot:
            tipStr = tipStr[1:]

        typeList = propertyv[0]
        attrName = propertyv[1]
        enumStr = propertyv[3]

        #别名
        nickAttrName = attrName
        nickIndex = attrName.find("(")
        if nickIndex >= 0:
            nickAttrName = attrName[nickIndex + 1:-1]
            attrName = attrName[0:nickIndex]

        #从数组生成映射表
        mayBeFromListIndex = tipStr.find("fromList<")
        mayBeFromList = mayBeFromListIndex >= 0
        maybeFromListKeyName = ""
        maybeFromListIdName = ""
        if mayBeFromList:
            mayBeFromListIndex2 = tipStr.find(">", mayBeFromListIndex + 1)
            if mayBeFromListIndex2 >= 0:
                listInfo = tipStr[mayBeFromListIndex + len("fromList<") : mayBeFromListIndex2]
                kvIndex = listInfo.find(",")
                if kvIndex >= 0:
                    maybeListName = listInfo[0 : kvIndex].strip()
                    maybeFromListIdName = get_property_name(listInfo[kvIndex + 1:].strip())
                else:
                    maybeListName = listInfo.strip()
                if len(maybeListName) > 0:
                    maybeFromListKeyName = maybeListName
                else:
                    maybeFromListKeyName = attrName

            else:
                mayBeFromList = False
            #注释恢复
            tipStr = tipStr[0 : mayBeFromListIndex]

        enumIndex = enumStr.find("(")
        if enumIndex >= 0:
            enumStr = enumStr[0:enumIndex]

        enumStrTmp = ""
        for c in enumStr:
            if c.lower() != c:
                enumStrTmp += "_" + c
            else:
                enumStrTmp += c

        enumStr = enumStrTmp.upper().replace("__", "_")

        enumInfo += "\t/**" + tipStr + "*/\n"
        if forServer:
            enumInfo += "\t" + enumStr + ",\n"
        else:
            enumInfo += "\t" + enumStr + " = " + str(i) + ",\n"

        getvMethond += "\t\t\tcase E_" + enumName + "." + enumStr + ": return this._" + attrName + ";\n"
        setvMethond += "\t\t\tcase E_" + enumName + "." + enumStr + ": this._" + attrName + " = v; break;\n"

        # 用到了map
        if typeList[0] == 1:
            if not ("HashMap" in classImported):
                classImported.append("HashMap")
                importInfo += "import {" + \
                    " HashMap } from '../../api/struct/HashMap';\n"

        # 有自定义类型
        if typeList[1] == 1:
            if typeList[0] == 1:
                inName = get_class_name(typeList[3])
            else:
                inName = get_class_name(typeList[2])
            if not (inName in classImported):
                classImported.append(inName)
                importInfo += "import { " + inName + \
                    " } from './" + inName + "';\n"

        classInfo += "\t/**" + tipStr

        #添加详细的数值位
        if typeList[1] == 0:
            if typeList[0] == 1:
                if "number" == get_normal_type_desc(typeList[3]):
                    classInfo += " (" + typeList[2] + ", " + typeList[3] + ")" 
            else:
                if "number" == get_normal_type_desc(typeList[2]):
                    classInfo += " (" + typeList[2] + ")" 

        classInfo += "*/\n"
        classInfo += "\tprotected _" + attrName
        attrFuncName = attrName[0:1].upper() + attrName[1:]

        #别名
        if nickAttrName != attrName:
            parseMethond += "\t\tif (!json." + attrName + " && json." + nickAttrName + ") {\n"
            parseMethond += "\t\t\tjson." + attrName + " = json." + nickAttrName + ";\t//别名\n"
            parseMethond += "\t\t}\n"

        # map
        if typeList[0] == 1:
            keyType = get_normal_type_desc(typeList[2])
            keyListFlagIndex = keyType.find("[")
            if  keyListFlagIndex >= 0:
                keyType = keyType[0 : keyListFlagIndex]

            valueType = ""
            if typeList[1] == 0:
                valueType = get_normal_type_desc(typeList[3])
            else:
                valueType = get_class_name(typeList[3])
            
            mapType = "HashMap<" + keyType + ", " + valueType + ">"
            classInfo += ": " + mapType + " = null;\n"

            #get set
            methondInfo += "\n\t/**设置" + tipStr + "*/\n"
            methondInfo += "\tpublic put" + attrFuncName + "(k: " + keyType + ", v: " + valueType + "): " + valueType + " {\n"
            methondInfo += "\t\tconst ov = this._" + attrName + ".put(k, v);\n"
            if needInClient and forServer and exportFinalUpdate:
                methondInfo += "\t\tthis.getUpdateInfo().add(E_" + enumName + "." + enumStr + ", k, ov);\n"
            methondInfo += "\t\treturn ov"
            if valueType == "number":
                methondInfo += " || 0"
            methondInfo += ";\n\t}\n\n"

            methondInfo += "\n\t/**获取" + tipStr + "*/\n"
            methondInfo += "\tpublic get" + attrFuncName + "(k: " + keyType + ") {\n"
            methondInfo += "\t\treturn this._" + attrName + ".get(k)"
            if valueType == "number":
                methondInfo += " || 0"
            methondInfo += ";\n\t}\n\n"

            methondInfo += "\n\t/**删除" + tipStr + "*/\n"
            methondInfo += "\tpublic remove" + attrFuncName + "(k: " + keyType
            if typeList[1] == 1 or keyType == "string":
                if not is_ts_normal_type(valueType):
                    methondInfo += ", autoDestroy = false"
                methondInfo += "): " + valueType +" {\n"
                methondInfo += "\t\tconst ov = this._" + attrName + ".remove(k);\n"
                if not is_ts_normal_type(valueType):
                    methondInfo += "\t\tif (autoDestroy && ov) {\n"
                    methondInfo += "\t\t\tov.destroy();\n"
                    methondInfo += "\t\t}\n"

                if needInClient and forServer and exportFinalUpdate:
                    methondInfo += "\t\tthis.getUpdateInfo().add(E_" + enumName + "." + enumStr + ", k, ov);\n"
            else:
                methondInfo += "): " + valueType +" {\n"
                methondInfo += "\t\tconst ov = this._" + attrName + ".remove(k);\n"
            methondInfo += "\t\treturn ov"
            if valueType == "number":
                methondInfo += " || 0"
            methondInfo += ";\n\t}\n\n"
            
            
            methondInfo += "\n\t/**获取" + tipStr + "映射表-键值(外部改变将导致出错，只能用于遍历)*/\n"
            methondInfo += "\tpublic get" + attrFuncName + "Keys(): " + keyType + "[] {\n"
            methondInfo += "\t\treturn this._" + attrName + ".getKeys();\n"
            methondInfo += "\t}\n\n"

            methondInfo += "\n\t/**获取" + tipStr + "映射表-值(外部改变将导致出错，只能用于遍历)*/\n"
            methondInfo += "\tpublic get" + attrFuncName + "Values(): " + valueType + "[] {\n"
            methondInfo += "\t\treturn this._" + attrName + ".getValues();\n"
            methondInfo += "\t}\n\n"

            methondInfo += "\n\t/**清空" + tipStr + "映射表*/\n"
            methondInfo += "\tpublic clear" + attrFuncName + "Map("
            if not is_ts_normal_type(valueType):
                methondInfo += "autoDestroy = false"
            methondInfo += "): void {\n"
            if typeList[1] == 1:
                methondInfo += "\t\tconst ks = this._" + attrName + ".getKeys();\n"
                methondInfo += "\t\tfor (let i = ks.length - 1; i >= 0; i--) {\n"
                methondInfo += "\t\t\tthis.remove" + attrFuncName + "(ks[i], autoDestroy);\n"
                methondInfo += "\t\t}\n"
            else:
                methondInfo += "\t\tthis._" + attrName + ".clear();\n"
            methondInfo += "\t}\n\n"

            #初始化
            resetPropertyMethond += "\t\t//" + tipStr + "\n"
            resetPropertyMethond += "\t\tif (this._" + attrName + ") {\n"
            if typeList[1] == 1:
                resetPropertyMethond += "\t\t\tconst list = this._" + attrName + ".getValues();\n"
                resetPropertyMethond += "\t\t\tfor (let i = 0, len = list.length; i < len; i++) {\n"
                resetPropertyMethond += "\t\t\t\tlist[i].destroy();\n"
                resetPropertyMethond += "\t\t\t}\n"
                
            resetPropertyMethond += "\t\t\tthis._" + attrName + ".clear();\n"
            resetPropertyMethond += "\t\t}\n\t\telse {\n"
            #resetPropertyMethond += "\t\t\tif (!fromDestroy) {\n"
            resetPropertyMethond += "\t\t\tthis._" + attrName + " = new " + mapType + "();\n"
            #resetPropertyMethond += "\t\t\t}\n"
            resetPropertyMethond += "\t\t}\n"

            #序列化
            stringifyMethond += "\t\tif (this._" + attrName + ".size() > 0) {\n"
            stringifyMethond += "\t\t\tconst ks = this._" + attrName + ".getKeys();\n"
            stringifyMethond += "\t\t\tconst vs = this._" + attrName + ".getValues();\n"
            if typeList[1] == 0:
                stringifyMethond += "\t\t\tjson." + attrName + " = [ks, vs];\n"
            else:
                stringifyMethond += "\t\t\tconst list: string[] = [];\n"
                stringifyMethond += "\t\t\tfor (let i = 0, len = vs.length; i < len; i++) {\n"
                stringifyMethond += "\t\t\t\tlist[i] = vs[i].stringify(false);\n\t\t\t}\n"
                stringifyMethond += "\t\t\tjson." + attrName + " = [ks, list];\n"
            stringifyMethond += "\t\t}\n"

            parseMethond += "\t\tif (json." + attrName + ") {\n"
            parseMethond += "\t\t\tconst ks: " + keyType + "[] = json." + attrName + "[0]"
            
            if typeList[1] == 0:
                parseMethond += ";\n\t\t\tconst vs: " + valueType + "[] = json." + attrName + "[1];\n"
                parseMethond += "\t\t\tif (ks && vs && ks.length === vs.length) {\t//json\n"
                parseMethond += "\t\t\t\tthis._" + attrName + ".setKeyAndValueList(ks, vs);\n"
                parseMethond += "\t\t\t}\n"
                parseMethond += "\t\t\telse if (json." + attrName + ".getKeys && json." + attrName + ".getValues) {\t//结构体\n"
                parseMethond += "\t\t\t\tconst ks2 = json." + attrName + ".getKeys();\n"
                parseMethond += "\t\t\t\tconst vs2 = json." + attrName + ".getValues();\n"
                parseMethond += "\t\t\t\tif (ks2 && vs2 && ks2.length === vs2.length) {\n"
                parseMethond += "\t\t\t\t\tfor (let i = 0, len = vs2.length; i < len; i++) {\n"
                parseMethond += "\t\t\t\t\t\tthis._" + attrName + ".put(ks2[i], vs2[i]);\t//重新添加，防止数据公用后被释放导致bug\n"
                parseMethond += "\t\t\t\t\t}\n"
                parseMethond += "\t\t\t\t}\n"
            else:
                parseMethond += " || (json." + attrName + ".getKeys ? json." + attrName + ".getKeys() : null);\t//对象可能是json或者结构体\n"
                parseMethond += "\t\t\tconst vs: string[] = json." + attrName + "[1]"
                parseMethond += " || (json." + attrName + ".getValues ? json." + attrName + ".getValues() : null);\n"
                parseMethond += "\t\t\tif (ks && vs && ks.length === vs.length) {\n"
                parseMethond += "\t\t\t\tfor (let i = 0, len = vs.length; i < len; i++) {\n"
                parseMethond += "\t\t\t\t\tthis._" + attrName + ".put(ks[i], " + valueType + ".create(vs[i]));\n"
                parseMethond += "\t\t\t\t}\n"
            parseMethond += "\t\t\t}\n"
            parseMethond += "\t\t}\n"

            #来源是数组解析
            if mayBeFromList:
                if maybeFromListKeyName == attrName:
                    parseMethond += "\t\tconsole.error(from list name === map name in " + attrName + " at " + className + ");\n"

                parseMethond += "\t\telse if (json." + maybeFromListKeyName + ") {\t//数组转表\n"
                parseMethond += "\t\t\tconst list: any[] = json." + maybeFromListKeyName + ";\n"
                parseMethond += "\t\t\tfor (let i = 0, len = list.length; i < len; i++) {\n"
                parseMethond += "\t\t\t\tconst tmp = " + valueType + ".create(list[i]);\n"

                parseMethond += "\t\t\t\tthis._" + attrName + ".put("
                if len(maybeFromListIdName) > 0:
                    parseMethond +=  "tmp." + maybeFromListIdName
                else:
                    if keyType == "string":
                        parseMethond += "i + ''"
                    else:
                        parseMethond += "i"
                parseMethond += ", tmp);\n"
                parseMethond += "\t\t\t}\n"
                parseMethond += "\t\t}\n"

            kt2 = typeList[2][0:1].upper() + typeList[2][1:]
            vt2 = typeList[3][0:1].upper() + typeList[3][1:]
            if vt2 == "Long":
                vt2 = "LongNumber"
            if kt2 == "Long":
                kt2 = "LongNumber"

            toBytesMethond += "\t\t//" + tipStr + "\n"
            toBytesMethond += "\t\t{\n"
            toBytesMethond += "\t\t\tconst ks = this._" + attrName + ".getKeys();\n"
            toBytesMethond += "\t\t\tconst vs = this._" + attrName + ".getValues();\n"
            toBytesMethond += "\t\t\tconst len = ks.length;\n"
            toBytesMethond += "\t\t\tbyte.writeUint16(len);\n"
            toBytesMethond += "\t\t\tfor (let i = 0; i < len; i++) {\n"
            toBytesMethond += "\t\t\t\tbyte.write" + kt2 + "(ks[i]);\n"
            if typeList[1] == 0:
                toBytesMethond += "\t\t\t\tbyte.write" + vt2 + "(vs[i]);\n"
            else:
                toBytesMethond += "\t\t\t\tvs[i].toBytes(byte);\n"
            toBytesMethond += "\t\t\t}\n"
            toBytesMethond += "\t\t}\n"

            fromBytesMethond += "\t\t//" + tipStr + "\n"
            fromBytesMethond += "\t\t{\n"
            fromBytesMethond += "\t\t\tconst len = byte.readUint16();\n"
            fromBytesMethond += "\t\t\tfor (let i = 0; i < len; i++) {\n"
            fromBytesMethond += "\t\t\t\tconst k = byte.read" + kt2 + "();\n"
            if typeList[1] == 0:
                fromBytesMethond += "\t\t\t\tconst v = byte.read" + vt2 + "();\n"
            else:
                fromBytesMethond += "\t\t\t\tconst v = " + valueType + ".create();\n"
                fromBytesMethond += "\t\t\t\tv.fromBytes(byte);\n"
            fromBytesMethond += "\t\t\t\tthis._" + attrName + ".put(k, v);\n"
            fromBytesMethond += "\t\t\t}\n"
            fromBytesMethond += "\t\t}\n"

            #比对
            getFinalUpdateInfo += "\n\t\t\t//" + tipStr + "\n"
            getFinalUpdateInfo += "\t\t\tif (idx === E_" + enumName + "." + enumStr + ") {\n"
            getFinalUpdateInfo += "\t\t\t\tconst k: " + keyType + " = us[i + 1];\n"
            getFinalUpdateInfo += "\t\t\t\tconst oldv: " + valueType + " = us[i + 2];\n"
            getFinalUpdateInfo += "\t\t\t\tconst newv = this.get" + attrFuncName + "(k);\n"
            if typeList[1] == 0:
                getFinalUpdateInfo += "\t\t\t\tif (oldv !== newv) {\n"
                getFinalUpdateInfo += "\t\t\t\t\tupdates.push(idx, k, newv);\n"
            else:
                getFinalUpdateInfo += "\t\t\t\tif (oldv !== newv) {\n"
                getFinalUpdateInfo += "\t\t\t\t\tif (oldv && newv) {\n"
                getFinalUpdateInfo += "\t\t\t\t\t\tconst fui = newv.getFinalUpdate();\n"
                getFinalUpdateInfo += "\t\t\t\t\t\tif (fui) {\n"
                getFinalUpdateInfo += "\t\t\t\t\t\t\tupdates.push(idx, k, 2, fui);\n"
                getFinalUpdateInfo += "\t\t\t\t\t\t}\n"
                getFinalUpdateInfo += "\t\t\t\t\t}\n"
                getFinalUpdateInfo += "\t\t\t\t\telse if (newv) {\n"
                getFinalUpdateInfo += "\t\t\t\t\t\tupdates.push(idx, k, 1, newv.stringify(false));\n"
                getFinalUpdateInfo += "\t\t\t\t\t}\n"
                getFinalUpdateInfo += "\t\t\t\t\telse {\n"
                getFinalUpdateInfo += "\t\t\t\t\t\tupdates.push(idx, k, 0);\n"
                getFinalUpdateInfo += "\t\t\t\t\t}\n"
            getFinalUpdateInfo += "\t\t\t\t}\n"
            getFinalUpdateInfo += "\t\t\t\tcontinue;\n"
            getFinalUpdateInfo += "\t\t\t}\n"

            #更新处理
            processUpdateMethond += "\n\t\t\t//" + tipStr + "\n"
            processUpdateMethond += "\t\t\tif (idx === E_" + enumName + "." + enumStr + ") {\n"
            processUpdateMethond += "\t\t\t\tconst k: " + keyType + " = us[i + 1];\n"
            if typeList[1] == 1:
                processUpdateMethond += "\t\t\t\tconst ctrl: number = us[i + 2];\n"
                processUpdateMethond += "\t\t\t\tif (ctrl === 0) {\n"
                processUpdateMethond += "\t\t\t\t\tconst oldv = this.remove" + attrFuncName + "(k);\n"
                processUpdateMethond += "\t\t\t\t\tif (oldv) {\n"
                processUpdateMethond += "\t\t\t\t\t\toldv.destroy()\n"
                processUpdateMethond += "\t\t\t\t\t}\n"
                processUpdateMethond += "\t\t\t\t}\n"

                processUpdateMethond += "\t\t\t\telse if (ctrl === 1) {\n"
                processUpdateMethond += "\t\t\t\t\tconst newv = " + valueType + ".create(us[i + 3]);\n"
                processUpdateMethond += "\t\t\t\t\tconst oldv = this.put" + attrFuncName + "(k, newv);\n"
                processUpdateMethond += "\t\t\t\t\tif (oldv) {\n"
                processUpdateMethond += "\t\t\t\t\t\toldv.destroy()\n"
                processUpdateMethond += "\t\t\t\t\t}\n"
                processUpdateMethond += "\t\t\t\t}\n"

                processUpdateMethond += "\t\t\t\telse {\n"
                processUpdateMethond += "\t\t\t\t\tconst curv = this.get" + attrFuncName + "(k);\n"
                processUpdateMethond += "\t\t\t\t\tif (curv) {\n"
                processUpdateMethond += "\t\t\t\t\t\tcurv.processUpdate(us[i + 3]);\n"
                processUpdateMethond += "\t\t\t\t\t}\n"
                processUpdateMethond += "\t\t\t\t\telse {\n"
                processUpdateMethond += "\t\t\t\t\t\tconsole.error('" + myClassName + " " + valueType + " is not exist when update! k = ' + k);\n"
                processUpdateMethond += "\t\t\t\t\t}\n"
                processUpdateMethond += "\t\t\t\t}\n"

                processUpdateMethond += "\t\t\t\tIAsync.dispatch(eventID, idx, k, ctrl);\n"
                processUpdateMethond += "\t\t\t\ti += ctrl === 0 ? 3 : 4;\n"
            else:
                processUpdateMethond += "\t\t\t\tconst newv :" + valueType + " = us[i + 2];\n"
                processUpdateMethond += "\t\t\t\tconst oldv = this.put" + attrFuncName + "(k, newv);\n"
                processUpdateMethond += "\t\t\t\tIAsync.dispatch(eventID, idx, k, newv, oldv);\n"
                processUpdateMethond += "\t\t\t\ti += 3;\n"
           
            processUpdateMethond += "\t\t\t\tcontinue;\n"
            processUpdateMethond += "\t\t\t}\n"

            #比对生成
            if needInClient:
                getCompareInfoMethond += "\n\t\t//" + tipStr + "\n"
                getCompareInfoMethond += "\t\t{\n"
                getCompareInfoMethond += "\t\t\tconst idx = E_" + myClassName + "." + enumStr + ";\n"
                getCompareInfoMethond += "\t\t\tconst ks1 = this._" + attrName + ".getKeys();\n"
                getCompareInfoMethond += "\t\t\tconst ks2 = other._" + attrName + ".getKeys();\n"
                if typeList[1] == 0:
                    getCompareInfoMethond += "\t\t\tconst vs1 = this._" + attrName + ".getValues();\n"
                    getCompareInfoMethond += "\t\t\tconst vs2 = other._" + attrName + ".getValues();\n"
                    getCompareInfoMethond += "\t\t\tconst rs = MathUtils.intersectSortedArray(ks1, ks2, vs1, vs2);\n"
                else:
                    getCompareInfoMethond += "\t\t\tconst rs = MathUtils.intersectSortedArray(ks1, ks2);\n"
                needMathUtils = True
                getCompareInfoMethond += "\t\t\tif (rs[0].length > 0) {\n"
                getCompareInfoMethond += "\t\t\t\tconst list = rs[0];\n"
                getCompareInfoMethond += "\t\t\t\tfor (let i = 0, len = list.length; i < len; i++) {\n"
                getCompareInfoMethond += "\t\t\t\t\tconst k = list[i];\n"
                getCompareInfoMethond += "\t\t\t\t\tconst newv = this.get" + attrFuncName + "(k);\n"
            
                if typeList[1] == 1:
                    getCompareInfoMethond += "\t\t\t\t\tconst oldv = other.get" + attrFuncName + "(k);\n"
                    getCompareInfoMethond += "\t\t\t\t\tconst ui = newv.getCompareInfo(oldv);\n"
                    getCompareInfoMethond += "\t\t\t\t\tif (ui && ui.length > 0) {\n"
                    getCompareInfoMethond += "\t\t\t\t\t\tupdates.push(idx, k, 2, ui);\n"
                    getCompareInfoMethond += "\t\t\t\t\t}\n"
                else:
                    getCompareInfoMethond += "\t\t\t\t\tupdates.push(idx, k, newv);\n"
                
                getCompareInfoMethond += "\t\t\t\t}\n"
                getCompareInfoMethond += "\t\t\t}\n"

                getCompareInfoMethond += "\t\t\tif (rs[1].length > 0) {\n"
                getCompareInfoMethond += "\t\t\t\tconst list = rs[1];\n"
                getCompareInfoMethond += "\t\t\t\tfor (let i = 0, len = list.length; i < len; i++) {\n"
                getCompareInfoMethond += "\t\t\t\t\tconst k = list[i];\n"
                getCompareInfoMethond += "\t\t\t\t\tconst newv = this.get" + attrFuncName + "(k);\n"
                if typeList[1] == 1:
                    getCompareInfoMethond += "\t\t\t\t\tupdates.push(idx, k, 1, newv.stringify(false));\n"
                else:
                    getCompareInfoMethond += "\t\t\t\t\tupdates.push(idx, k, newv);\n"
                getCompareInfoMethond += "\t\t\t\t}\n"
                getCompareInfoMethond += "\t\t\t}\n"

                getCompareInfoMethond += "\t\t\tif (rs[2].length > 0) {\n"
                getCompareInfoMethond += "\t\t\t\tconst list = rs[2];\n"
                getCompareInfoMethond += "\t\t\t\tfor (let i = 0, len = list.length; i < len; i++) {\n"
                getCompareInfoMethond += "\t\t\t\t\tupdates.push(idx, list[i], 0);\n"
                getCompareInfoMethond += "\t\t\t\t}\n"
                getCompareInfoMethond += "\t\t\t}\n"
                getCompareInfoMethond += "\t\t}\n"

        # list
        elif typeList[0] == 2:
            valueType = ""
            if typeList[1] == 0:
                valueType = get_normal_type_desc(typeList[2])
            else:
                valueType = get_class_name(typeList[2])
            classInfo += ": " + valueType + "[] = [];\n"

            #set get
            methondInfo += "\n\t/**增加" + tipStr + "*/\n"
            methondInfo += "\tpublic add" + attrFuncName + "(v: " + valueType + "): void {\n"
            methondInfo += "\t\tif (this._" + attrName + ".indexOf(v) === -1) {\n"
            methondInfo += "\t\t\tthis._" + attrName + ".push(v);\n"
            if needInClient and forServer and exportFinalUpdate:
                methondInfo += "\t\t\tthis.getUpdateInfo().add(E_" + enumName + "." + enumStr + ", 1, v);\n"
            methondInfo += "\t\t}\n"
            methondInfo += "\t}\n"

            methondInfo += "\n\t/**删除" + tipStr + "*/\n"
            methondInfo += "\tpublic remove" + attrFuncName + "(v: " + valueType + "): void {\n"
            methondInfo += "\t\tconst idx = this._" + attrName + ".indexOf(v);\n"
            methondInfo += "\t\tif (idx >= 0) {\n"
            methondInfo += "\t\t\tthis._" + attrName + ".splice(idx, 1);\n"
            if needInClient and forServer and exportFinalUpdate:
                methondInfo += "\t\t\tthis.getUpdateInfo().add(E_" + enumName + "." + enumStr + ", 0, v);\n"
            methondInfo += "\t\t}\n"
            methondInfo += "\t}\n"

            methondInfo += "\n\t/**获取" + tipStr + "列表*/\n"
            methondInfo += "\tpublic get" + attrFuncName + "List(): " + valueType + "[] {\n"
            methondInfo += "\t\treturn this._" + attrName + ";\n"
            methondInfo += "\t}\n"

            #初始化
            resetPropertyMethond += "\t\t//" + tipStr + "\n"
            resetPropertyMethond += "\t\tif (this._" + attrName + ") {\n"
            if typeList[1] == 1:
                resetPropertyMethond += "\t\t\tconst list = this._" + attrName + ";\n"
                resetPropertyMethond += "\t\t\tfor (let i = 0, len = list.length; i < len; i++) {\n"
                resetPropertyMethond += "\t\t\t\tlist[i].destroy();\n"
                resetPropertyMethond += "\t\t\t}\n"
                
            resetPropertyMethond += "\t\t\tthis._" + attrName + ".length = 0;\n"
            resetPropertyMethond += "\t\t}\n\t\telse {\n\t\t\t"
            resetPropertyMethond += "this._" + attrName + " = [];\n"
            resetPropertyMethond += "\t\t}\n"

            #序列化
            stringifyMethond += "\t\tif (this._" + attrName + ") {\n"
            if typeList[1] == 0:
                stringifyMethond += "\t\t\tjson." + attrName + " = this._" + attrName + ";\n"
            else:
                stringifyMethond += "\t\t\tconst list: string[] = [];\n"
                stringifyMethond += "\t\t\tconst vs = this._" + attrName + ";\n"
                stringifyMethond += "\t\t\tfor (let i = 0, len = vs.length; i < len; i++) {\n"
                stringifyMethond += "\t\t\t\tlist[i] = vs[i].stringify(false);\n\t\t\t}\n"
                stringifyMethond += "\t\t\tjson." + attrName + " = list;\n"
            stringifyMethond += "\t\t}\n"

            parseMethond += "\t\tif (json." + attrName + ") {\n"
            if typeList[1] == 0:
                parseMethond += "\t\t\tthis._" + attrName + " = json." + attrName + ";\n"
            else:
                parseMethond += "\t\t\tconst list = json." + attrName + ";\n"
                parseMethond += "\t\t\tfor (let i = 0, len = list.length; i < len; i++) {\n"
                parseMethond += "\t\t\t\tthis._" + attrName + ".push(" + valueType + ".create(list[i]));\n"
                parseMethond += "\t\t\t}\n"
            parseMethond += "\t\t}\n"

            #clone
            toBytesMethond += "\t\t//" + tipStr + "\n"
            toBytesMethond += "\t\t{\n"
            toBytesMethond += "\t\t\tconst list = this._" + attrName + ";\n"
            toBytesMethond += "\t\t\tif (list) {\n"
            toBytesMethond += "\t\t\t\tbyte.writeUint32(list.length);\n"

            fromBytesMethond += "\t\t//" + tipStr + "\n"
            fromBytesMethond += "\t\t{\n"
            fromBytesMethond += "\t\t\tconst len = byte.readUint32();\n"
    
            if typeList[1] == 0:
                vt2 = typeList[2][0:1].upper() + typeList[2][1:]
                if vt2 == "Long":
                    vt2 = "LongNumber"

                toBytesMethond += "\t\t\t\tfor (let i = 0, len = list.length; i < len; i++) {\n"
                toBytesMethond += "\t\t\t\t\tbyte.write" + vt2 + "(list[i]);\n"
                toBytesMethond += "\t\t\t\t}\n"

                fromBytesMethond += "\t\t\tfor (let i = 0; i < len; i++) {\n"
                fromBytesMethond += "\t\t\t\tthis._" + attrName + "[i] = byte.read" + vt2 + "();\n"
                fromBytesMethond += "\t\t\t}\n"
            else:
                toBytesMethond += "\t\t\t\tfor (let i = 0, len = list.length; i < len; i++) {\n"
                toBytesMethond += "\t\t\t\t\tlist[i].toBytes(byte);\n"
                toBytesMethond += "\t\t\t\t}\n"

                fromBytesMethond += "\t\t\tfor (let i = 0; i < len; i++) {\n"
                fromBytesMethond += "\t\t\t\tconst cv = " + get_class_name(typeList[2]) + ".create();\n"
                fromBytesMethond += "\t\t\t\tcv.fromBytes(byte);\n"
                fromBytesMethond += "\t\t\t\tthis._" + attrName + "[i] = cv;\n"
                fromBytesMethond += "\t\t\t}\n"

            toBytesMethond += "\t\t\t}\n"
            toBytesMethond += "\t\t\telse {\n"
            toBytesMethond += "\t\t\t\tbyte.writeUint32(0);\n"
            toBytesMethond += "\t\t\t}\n"
            toBytesMethond += "\t\t}\n"
            fromBytesMethond += "\t\t}\n"

            #比对
            getFinalUpdateInfo += "\t\t\t//" + tipStr + "\n"
            getFinalUpdateInfo += "\t\t\tif (idx === E_" + enumName + "." + enumStr + ") {\n"
            getFinalUpdateInfo += "\t\t\t\tconst c: number = us[i + 1];\n"
            if typeList[1] == 0:
                getFinalUpdateInfo += "\t\t\t\tconst v: " + valueType + " = us[i + 2];\n"
            else:
                getFinalUpdateInfo += "\t\t\t\tconst v = (us[i + 2] as " + valueType + ").stringify(false);\n"
            getFinalUpdateInfo += "\t\t\t\tupdates.push(idx, c, v);\n"
            getFinalUpdateInfo += "\t\t\t\tcontinue;\n"
            getFinalUpdateInfo += "\t\t\t}\n"

            #更新处理
            processUpdateMethond += "\t\t\t//" + tipStr + "\n"
            processUpdateMethond += "\t\t\tif (idx === E_" + enumName + "." + enumStr + ") {\n"
            processUpdateMethond += "\t\t\t\tconst c: number = us[i + 1];\n"
            if typeList[1] == 1:
                processUpdateMethond += "\t\t\t\tconst v = " + valueType + ".create(us[i + 2]);\n"
                
            else:
                processUpdateMethond += "\t\t\t\tconst v: " + valueType + " = us[i + 2];\n"
                processUpdateMethond += "\t\t\t\tif (c === 0) {\n"
                processUpdateMethond += "\t\t\t\t\tconst idx = this._" + attrName + ".indexOf(v);\n"
                processUpdateMethond += "\t\t\t\t\tif (idx >= 0) {\n"
                processUpdateMethond += "\t\t\t\t\t\tthis._" + attrName + ".splice(idx, 1);\n"
                processUpdateMethond += "\t\t\t\t\t}\n"

                processUpdateMethond += "\t\t\t\t}\n\t\t\t\telse {\n"
                
                processUpdateMethond += "\t\t\t\t\tconst idx = this._" + attrName + ".indexOf(v);\n"
                processUpdateMethond += "\t\t\t\t\tif (idx === -1) {\n"
                processUpdateMethond += "\t\t\t\t\t\tthis._" + attrName + ".push(v);\n"
                processUpdateMethond += "\t\t\t\t\t}\n"

                processUpdateMethond += "\t\t\t\t}\n"

            processUpdateMethond += "\t\t\t\tIAsync.dispatch(eventID, idx, c, v);\n"
            processUpdateMethond += "\t\t\t\ti += 3;\n"
            processUpdateMethond += "\t\t\t\tcontinue;\n"
            processUpdateMethond += "\t\t\t}\n"

            #比对生成
            if needInClient:
                needMathUtils = True
                getCompareInfoMethond += "\n\t\t//" + tipStr + "\n"
                getCompareInfoMethond += "\t\t{\n"
                getCompareInfoMethond += "\t\t\tconst idx = E_" + myClassName + "." + enumStr + ";\n"
                getCompareInfoMethond += "\t\t\tconst rs = MathUtils.intersectSortedArray(this._" + attrName + ", other._" + attrName + ");\n"
                getCompareInfoMethond += "\t\t\tif (rs[0].length > 0) {\n"
                getCompareInfoMethond += "\t\t\t\tconst list = rs[0];\n"
                getCompareInfoMethond += "\t\t\t\tfor (let i = 0, len = list.length; i < len; i++) {\n"
                getCompareInfoMethond += "\t\t\t\t\tconst newv = list[i];\n"
                if typeList[1] == 1:
                    getCompareInfoMethond += "\t\t\t\t\tupdates.push(idx, 1, newv.stringify(false));\n"
                else:
                    getCompareInfoMethond += "\t\t\t\t\tupdates.push(idx, 1, newv);\n"
                
                getCompareInfoMethond += "\t\t\t\t}\n"
                getCompareInfoMethond += "\t\t\t}\n"

                getCompareInfoMethond += "\t\t\tif (rs[1].length > 0) {\n"
                getCompareInfoMethond += "\t\t\t\tconst list = rs[1];\n"
                getCompareInfoMethond += "\t\t\t\tfor (let i = 0, len = list.length; i < len; i++) {\n"
                getCompareInfoMethond += "\t\t\t\t\tconst newv = list[i];\n"
                if typeList[1] == 1:
                    getCompareInfoMethond += "\t\t\t\t\tupdates.push(idx, 1, newv.stringify(false));\n"
                else:
                    getCompareInfoMethond += "\t\t\t\t\tupdates.push(idx, 1, newv);\n"
                getCompareInfoMethond += "\t\t\t\t}\n"
                getCompareInfoMethond += "\t\t\t}\n"

                getCompareInfoMethond += "\t\t\tif (rs[2].length > 0) {\n"
                getCompareInfoMethond += "\t\t\t\tconst list = rs[2];\n"
                getCompareInfoMethond += "\t\t\t\tfor (let i = 0, len = list.length; i < len; i++) {\n"
                getCompareInfoMethond += "\t\t\t\t\tconst oldv = list[i];\n"
                if typeList[1] == 1:
                    getCompareInfoMethond += "\t\t\t\t\tupdates.push(idx, 0, oldv.getV(0));\n"
                else:
                    getCompareInfoMethond += "\t\t\t\t\tupdates.push(idx, 0, oldv);\n"
                getCompareInfoMethond += "\t\t\t\t}\n"
                getCompareInfoMethond += "\t\t\t}\n"
                getCompareInfoMethond += "\t\t}\n"

        # normal
        else:
            classInfo += ": "
            attrType = ""
            resetPropertyMethond += "\t\t//" + tipStr + "\n"
            if typeList[1] == 0:
                attrType = get_normal_type_desc(typeList[2])
                classInfo += attrType + ";\n"
                resetPropertyMethond += "\t\tthis._" + attrName + " = " + get_normal_type_default_value(attrType) + ";\n"
            else:
                attrType = get_class_name(typeList[2])
                classInfo += attrType + " = null;\n"
                #初始化
                resetPropertyMethond += "\t\tif (this._" + attrName + ") {\n"
                resetPropertyMethond += "\t\t\tthis._" + attrName + ".destroy();\n"
                resetPropertyMethond += "\t\t\tthis._" + attrName + " = null;\n"
                resetPropertyMethond += "\t\t}\n"
                resetPropertyMethond += "\t\tif (!fromDestroy) {\n"
                resetPropertyMethond += "\t\t\tthis._" + attrName + " = " + attrType + ".create();\n"
                resetPropertyMethond += "\t\t}\n"

            #set get
            methondInfo += "\n\t/**" + tipStr + "*/\n"
            methondInfo += "\tpublic get " + attrName + "() {\n"
            methondInfo += "\t\treturn this._" + attrName + ";\n\t}\n\n"

            if typeList[1] == 0:
                methondInfo += "\n\t/**" + tipStr + "*/\n"
                methondInfo += "\tpublic set " + attrName + "(v: " + attrType + ") {\n"
                
                if needInClient and forServer and exportFinalUpdate:
                    methondInfo += "\t\tif (this._" + attrName + " !== v) {\n"
                    methondInfo += "\t\t\tthis.getUpdateInfo().add(E_" + myClassName + "." + enumStr + ", 0, this._" + attrName + ");\n"
                    methondInfo += "\t\t\tthis._" + attrName + " = v;\n"
                    methondInfo += "\t\t}\n"
                else:
                    methondInfo += "\t\tthis._" + attrName + " = v;\n"
                methondInfo += "\t}\n\n"

            #序列化
            stringifyMethond += "\t\tif (this._" + attrName + ") {\n"
            if typeList[1] == 0:
                stringifyMethond += "\t\t\tjson." + attrName + " = this._" + attrName + ";\n" 
            else:
                stringifyMethond += "\t\t\tjson." + attrName + " = this._" + attrName + ".stringify(false);\n"
            stringifyMethond += "\t\t}\n"
               
            parseMethond += "\t\tif (json." + attrName + ") {\n"
            if typeList[1] == 0:
                parseMethond += "\t\t\tthis._" + attrName + " = json." + attrName + ";\n"
            else:
                parseMethond += "\t\t\tthis._" + attrName + ".destroy();\n"
                parseMethond += "\t\t\tthis._" + attrName + " = " + attrType + ".create(json." + attrName + ");\n"
            parseMethond += "\t\t}\n"

            if typeList[1] == 0:
                vt2 = typeList[2][0:1].upper() + typeList[2][1:]
                if vt2 == "Long":
                    vt2 = "LongNumber"
                toBytesMethond += "\t\tbyte.write" + vt2 + "(this._" + attrName + ");\n"
                fromBytesMethond += "\t\tthis._" + attrName + " = byte.read" + vt2 + "();\n"
            else:
                toBytesMethond += "\t\tthis._" + attrName + ".toBytes(byte);\n"
                fromBytesMethond += "\t\tthis._" + attrName + ".fromBytes(byte);\n"

            #比对
            getFinalUpdateInfo += "\t\t\t//" + tipStr + "\n"
            getFinalUpdateInfo += "\t\t\tif (idx === E_" + enumName + "." + enumStr + ") {\n"
            if typeList[1] == 0:
                getFinalUpdateInfo += "\t\t\t\tconst " + attrName + ": " + attrType + " = us[i + 2];\n"
                getFinalUpdateInfo += "\t\t\t\tif (this._" + attrName + " !== " + attrName + ") {\n"
                getFinalUpdateInfo += "\t\t\t\t\tupdates.push(idx, this._" + attrName + ");\n"
            else:
                getFinalUpdateInfo += "\t\t\t\tconst fui = this._" + attrName + ".getFinalUpdate();\n"
                getFinalUpdateInfo += "\t\t\t\tif (fui) {\n"
                getFinalUpdateInfo += "\t\t\t\t\tupdates.push(idx, fui);\n"
            getFinalUpdateInfo += "\t\t\t\t}\n"
            getFinalUpdateInfo += "\t\t\t\tcontinue;\n"
            getFinalUpdateInfo += "\t\t\t}\n"

            #更新处理
            processUpdateMethond += "\t\t\t//" + tipStr + "\n"
            processUpdateMethond += "\t\t\tif (idx === E_" + enumName + "." + enumStr + ") {\n"
            if typeList[1] == 1:
                processUpdateMethond += "\t\t\t\tconst fui: string = us[i + 1];\n"
                processUpdateMethond += "\t\t\t\tif (this._" + attrName + ") {\n"
                processUpdateMethond += "\t\t\t\t\tthis._" + attrName + ".processUpdate(fui);\n"
                processUpdateMethond += "\t\t\t\t}\n"
                processUpdateMethond += "\t\t\t\telse {\n"
                processUpdateMethond += "\t\t\t\t\tconsole.error('" + myClassName + " " + attrName + " is null when update.');\n"
                processUpdateMethond += "\t\t\t\t}\n"
                processUpdateMethond += "\t\t\t\tIAsync.dispatch(eventID, idx);\n"
            else:
                processUpdateMethond += "\t\t\t\tconst oldv = this._" + attrName + ";\n"
                processUpdateMethond += "\t\t\t\tthis._" + attrName + " = us[i + 1];\n"
                processUpdateMethond += "\t\t\t\tIAsync.dispatch(eventID, idx, this._" + attrName + ", oldv);\n"
            processUpdateMethond += "\t\t\t\ti += 2;\n"
            processUpdateMethond += "\t\t\t\tcontinue;\n"
            processUpdateMethond += "\t\t\t}\n"

            #比对处理
            if needInClient:
                if typeList[1] == 1:
                    getCompareInfoMethond += "\t\t//" + tipStr + "\n"
                    getCompareInfoMethond += "\t\t{\n"
                    getCompareInfoMethond += "\t\t\tconst ui = this._" + attrName + ".getCompareInfo(other._" + attrName + ");\n"
                    getCompareInfoMethond += "\t\t\tif (ui && ui.length > 0) {\n"
                    getCompareInfoMethond += "\t\t\t\tupdates.push(E_" + myClassName + "." + enumStr + ", ui);\n"
                    getCompareInfoMethond += "\t\t\t}\n"
                    getCompareInfoMethond += "\t\t}\n"
                else:
                    getCompareInfoMethond += "\t\tif (this._" + attrName + " !== other._" + attrName + ") {\n"
                    getCompareInfoMethond += "\t\t\tupdates.push(E_" + myClassName + "." + enumStr + ", this._" + attrName + ");\n"
                    getCompareInfoMethond += "\t\t}\n"

    # end for i in range(0, len(propertyList)):
    
    if forServer and exportFinalUpdate:
        classInfo += "\n\t/**更新统计*/\n"
        classInfo += "\tprotected _sui: StructUpdateInfo = null;\n"

    if forServer:
        enumInfo += "\t/**枚举数量*/\n\tEnumCount\n}"
    else:
        enumInfo += "\t/**枚举数量*/\n\tEnumCount = " + str(len(propertyList)) + "\n}"

    if (not forServer):
        importInfo += "import { ITimer } from '../../api/timer/ITimer';\n"
        if len(processUpdateMethond) > 0:
            importInfo += "import { IAsync } from '../../api/event/IAsync';\n"

    #特殊情况下不写指定函数
    ignoreSomeMethod = is_class_ignore_methond(classDesc)

    #导入特殊对象


    #开始写入
    # if parseMethond.find("ArrayPool") >= 0 or stringifyMethond.find("ArrayPool") >= 0 or (not ignoreSomeMethod and getCompareInfoMethond.find("ArrayPool") >= 0) :
    #     importInfo =  "import { ArrayPool } from '../../api/utils/ArrayPool';\n" + importInfo
    if not ignoreSomeMethod:
        importInfo =  "import { Byte } from '../../api/io/Byte';\n" + importInfo
    if needMathUtils:
        importInfo += "import { MathUtils } from '../../api/math/MathUtils';\n"
    classFile.write(importInfo)
    classFile.write("\n\n\n")
    classFile.write(enumInfo)
    classFile.write("\n\n\n")
    classFile.write(classInfo)
    classFile.write(methondInfo)

    #
    setvMethond += "\t\t\tdefault: break;\n\t\t}\n\t}\n\n\n"
    getvMethond += "\t\t\tdefault: return null;\n\t\t}\n\t}\n"
    classFile.write(getvMethond)
    classFile.write(setvMethond)

    #
    resetPropertyMethond += "\t}\n\n\n"
    classFile.write(resetPropertyMethond)

    stringifyMethond += "\n\t\treturn toString ? JSON.stringify(json) : json;\n\t}\n\n\n"
    classFile.write(stringifyMethond)
    classFile.write(parseMethond + "\t\treturn this;\n\t}\n")

    if not ignoreSomeMethod:
        classFile.write("\n\n" + toBytesMethond + "\t}\n")
        classFile.write("\n\n" + fromBytesMethond + "\t\treturn this;\n\t}\n")
        classFile.write(cloneMethond)
    
    if forServer and exportFinalUpdate:
        classFile.write(clearUpdateInfoMethond)
        classFile.write(getUpdateInfoMethond)

    #更新统计
    getFinalUpdateInfo += "\t\t}\n"
    getFinalUpdateInfo += "\n\t\t//序列化\n"
    getFinalUpdateInfo += "\t\tconst jsonv = updates.length === 0 ? null : JSON.stringify(updates);\n"
    # getFinalUpdateInfo += "\t\tArrayPool.recover(updates);\n" 
    getFinalUpdateInfo += "\t\treturn jsonv;\n"
    getFinalUpdateInfo += "\t}\n"

    if forServer and exportFinalUpdate:
        classFile.write(getFinalUpdateInfo)

    #更新处理
    processUpdateMethond += "\n\t\t\tconsole.error('[Struct Data] can not find enum in " + myClassName + " with idx = ' + idx + ', version maybe wrong.')\n"
    processUpdateMethond += "\t\t}\n"
    processUpdateMethond += "\n\t\t//全更事件\n"
    processUpdateMethond += "\t\tITimer.callLater(this, this.dispatchTotalUpdate);\n"
    processUpdateMethond += "\t}\n"
    if (not ignoreSomeMethod) and (not forServer):
        classFile.write(processUpdateMethond)

    #完全对比
    getCompareInfoMethond += "\n\t\tconst jsonv = updates.length === 0 ? null : JSON.stringify(updates);\n"
    # getCompareInfoMethond += "\t\tArrayPool.recover(updates);\n"
    getCompareInfoMethond += "\t\treturn jsonv;\n"
    getCompareInfoMethond += "\t}\n"
    if (not ignoreSomeMethod):
        classFile.write(getCompareInfoMethond)

    if (not ignoreSomeMethod) and (not forServer):
        dispatchTotalUpdate = "\n\n\t/**全部更新*/\n"
        dispatchTotalUpdate += "\tprotected dispatchTotalUpdate(): void {\n"
        dispatchTotalUpdate += "\t\tIAsync.dispatch(" + myClassName + ".TOTAL_EVENT_ID, this.getV(0));\n"
        dispatchTotalUpdate += "\t}\n"
        classFile.write(dispatchTotalUpdate)

    # 重置
    classFile.write("\n}\n")
    classFile.close()

# end write_class


# 一个个读取
# 写结构体
def write_file(fileName):
    inClass = False
    define_file = open(curPath + "/" + fileName, 'r', encoding='utf-8')
    line = define_file.readline()

    while line:
        strv = line.strip()
        line = define_file.readline()
        if len(strv) == 0:
            continue

        if inClass:
            if strv.find("}") >= 0:
                inClass = False
                print(className)
                write_class(className, propertyList, classDesc, True)   #True  False
                write_class(className, propertyList, classDesc, False)
            else:
                process_attribute(strv, propertyList)
        else:
            idx1 = strv.find("class ")
            idx2 = strv.find("{")
            if idx1 >= 0 and idx2 >= 0:
                inClass = True
                className = strv[idx1 + len("class"): idx2].strip()
                classDesc = strv[idx2:].replace("\t", "").replace(" ", "").strip()[3:]
                propertyList = []
    # end while
    define_file.close()

write_file("defines")
for file in os.listdir(curPath):
    if file.startswith("def_"):
        write_file(file)

