import { Byte } from "../io/Byte";
import { Loader } from "../io/Loader";
import { StringUtils } from "./StringUtils";


/**匹配规则 */
export const enum E_SensitiveWordMatch {
    /**最小 */
    Min,
    /**最大 */
    Max
}


/**敏感词 */
export abstract class SensitiveWord {

    /**敏感字符表 */
    private static dfaWordMap: {};

    /**初始化 */
    public static init(callback?: Function, filePath = 'sensitive_word.bin'): void {
        Loader.load(filePath, (data: typeof cc.Asset | undefined, success: boolean) => {
            if (success) {
                SensitiveWord.loadWords(data);
            }
            if (callback) {
                callback();
            }
        });
    }


    /**替换敏感词 */
    public static filterText(txt: string): string {
        if (!this.dfaWordMap) {
            return txt;
        }

        let resultTxt = txt;
        const ws = this.getSensitiveWord(resultTxt);
        if (ws && ws.length > 0) {
            for (let i = 0; i < ws.length; i++) {
                resultTxt = StringUtils.replaceAll(resultTxt, ws[i], '*');
            }
        }
        return resultTxt;
    }


    /** 获取文字中的敏感词 */
    public static getSensitiveWord(txt: string, matchType = E_SensitiveWordMatch.Max): string[] {
        let sensitiveWordList: string[];
        for (let i = 0; i < txt.length; i++) {
            const length = this.checkSensitiveWord(txt, i, matchType);
            if (length > 0) {
                const word = txt.substring(i, i + length);
                if (!sensitiveWordList) {
                    sensitiveWordList = [];
                }
                if (sensitiveWordList.indexOf(word) === -1) {
                    sensitiveWordList.push(word);
                }
                i = i + length - 1;
            }
        }
        return sensitiveWordList;
    }


    /**处理数据 */
    private static loadWords(data: any): void {
        if (data) {
            const byte = new Byte(data);
            const size = byte.readInt16();
            const ws = [];
            for (let i = 0; i < size; i++) {
                ws[i] = byte.readString();
            }
            this.dfaWordMap = this.addSensitiveWordToHashMap(ws);
        }
    }


    /**读取敏感词库，将敏感词放入HashSet中，构建一个DFA算法模型*/
    private static addSensitiveWordToHashMap(wordList: string[]): {} {
        const wordMap = {};
        for (const k in wordList) {
            let nowMap = wordMap;
            const word = wordList[k];
            for (let i = 0; i < word.length; i++) {
                const keyChar = word.charAt(i);
                const tempMap = nowMap[keyChar];
                if (tempMap) {
                    nowMap = tempMap;
                }
                else {
                    const newMap = {};
                    newMap['isEnd'] = '0';
                    nowMap[keyChar] = newMap;
                    nowMap = newMap;
                }
                if (i === word.length - 1) {
                    nowMap['isEnd'] = '1';
                }
            }
        }

        return wordMap;
    }


    /**检查文字中是否包含敏感字符， 如果存在，则返回敏感词字符的长度，不存在返回0*/
    private static checkSensitiveWord(txt: string, beginIndex: number, matchType: E_SensitiveWordMatch): number {
        let nowMap = this.dfaWordMap;
        if (!nowMap) {
            return 0;
        }

        txt = txt.toLowerCase();

        let flag = false;
        let matchFlag = 0;
        for (let i = beginIndex; i < txt.length; i++) {
            const word = txt.charAt(i);
            if (word === ' ' || word === ' ') {
                matchFlag++;
                continue;
            }

            nowMap = nowMap[word];
            if (!nowMap) {
                break;
            }

            matchFlag++;
            if ('1' === nowMap["isEnd"]) {
                flag = true;
                if (E_SensitiveWordMatch.Min == matchType) {    // 最小规则，直接返回,最大规则还需继续查找  
                    break;
                }
            }
        }

        // 长度必须大于等于1，为词  
        if (matchFlag < 2 || !flag) {
            matchFlag = 0;
        }

        return matchFlag;
    }
}