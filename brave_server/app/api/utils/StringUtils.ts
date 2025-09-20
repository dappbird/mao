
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
}