
/**字符串工具 */
export abstract class StringUtils {

    /**比较字符串 */
    public static compare(s1: string, s2: string): number {
        if (s1 === s2) {
            return 0;
        }
        if (s1.length !== s2.length) {
            return s1.length - s2.length;
        }
        return s1 < s2 ? -1 : 1;
    }

    /**大数后缀 */
    private static readonly SHOW_BIG_NUM_FLAGS = ['', 'K', 'M', 'B', 'T', 'aa', 'bb']; //['', 'k', 'm', 'g', 't', 'e', 'z', 'y', 'b'];

    /**获取显示字符串 */
    public static getBigNumberShow(sv: any): string {
        if (typeof (sv) !== 'string') {
            sv = sv + '';
        }

        if (parseInt(sv) < 1000) {
            return sv;
        }

        let count = 0;
        while (sv.length >= 6) {
            count++;
            sv = sv.substring(0, sv.length - 3);
        }

        if (sv.length >= 4) {
            count++;
            let suffix = sv.substring(sv.length - 3);
            sv = sv.substring(0, sv.length - 3);
            if (suffix.length > 2) {
                suffix = suffix.substring(0, 2);
            }
            sv = sv + '.' + suffix;
        }

        //小数点后无效0
        const idx = sv.indexOf('.');
        if (idx >= 0) {
            let idx2 = sv.length - 1;
            while (idx2 > idx) {
                if (sv.charAt(idx2) !== '0') {
                    break;
                }
                idx2--;
            }
            if (idx2 < sv.length - 1) {
                if (idx === idx2) {
                    sv = sv.substring(0, idx);
                }
                else {
                    sv = sv.substring(0, idx2 + 1);
                }
            }
        }

        if (count >= this.SHOW_BIG_NUM_FLAGS.length) {
            return '999bb';
        }
        else {
            return sv + this.SHOW_BIG_NUM_FLAGS[count];
        }
    }

    /**
     * 或者数值的字符串表示（万、亿结束）
     * @param data 
     * @param haveYi 
     * @param haveWan 
     */
    public static getNumberFlag(data: any = '0', haveYi = true, haveWan = true): string {
        let v = data.toString();
        if (haveYi && v.length >= 9) {
            const endFlag = "亿";
            const len = v.length - 8;
            if (len >= 3) {
                v = v.substring(0, len) + endFlag;
            }
            else if (len === 2) {
                const flag = v.substring(len, len + 1);
                if (flag === '0') {
                    v = v.substring(0, len) + endFlag;
                }
                else {
                    v = v.substring(0, len) + "." + flag + endFlag;
                }
            }
            else {
                const flag = v.substring(len, len + 2);
                if (flag === '00') {
                    v = v.substring(0, len) + endFlag;
                }
                else {
                    v = v.substring(0, len) + "." + flag + endFlag;
                }
            }
        }
        else if (haveWan && v.length >= 5) {
            const endFlag = "万";
            const len = v.length - 4;
            if (len >= 3) {
                v = v.substring(0, len) + endFlag;
            }
            else if (len === 2) {
                const flag = v.substring(len, len + 1);
                if (flag === '0') {
                    v = v.substring(0, len) + endFlag;
                }
                else {
                    v = v.substring(0, len) + "." + flag + endFlag;
                }
            }
            else {
                const flag = v.substring(len, len + 2);
                if (flag === '00') {
                    v = v.substring(0, len) + endFlag;
                }
                else {
                    v = v.substring(0, len) + "." + flag + endFlag;
                }
            }
        }
        return v;
    }


    /**
     * 以指定字符串开始
     * @param str 
     * @param flag 
     */
    public static startsWith(str: string, flag: string): boolean {
        return str && flag && str.indexOf(flag) === 0;
    }

    /**
     * 以指定字符串结束
     * @param str 
     * @param flag 
     */
    public static endsWith(str: string, flag: string): boolean {
        if (str && flag) {
            const idx = str.lastIndexOf(flag);
            if (idx >= 0) {
                return idx === str.length - flag.length;
            }
        }
        return false;
    }

    /**替换所有 */
    public static replaceAll(str: string, src: string, dst: string): string {
        return str.replace(new RegExp(src, "gm"), dst);
    }

    /**获取指定属性 */
    public static getQueryString(name: string): string | undefined {
        if (!window.location || !window.location.search) {
            return;
        }
        const reg: RegExp = new RegExp("(^|&)" + name + "=([^&]*)(&|$)");
        const r: any = window.location.search.substr(1).match(reg);
        if (r) {
            return unescape(r[2]);
        }
    }
}