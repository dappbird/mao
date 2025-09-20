import { Byte } from '../../api/io/Byte';
import { HashMap } from '../../api/struct/HashMap';


export const enum E_CDHangUp {
	/**id*/
	id,
	/**掉落池*/
	dropPool,
	/**掉落时间/分钟*/
	dropTime,
	/**关卡要求*/
	limitLevel,

	/**枚举数量*/
	EnumCount
}



export class CDHangUp{
	/**id*/
	public id: number;
	/**掉落池*/
	public dropPool: number[];
	/**掉落时间/分钟*/
	public dropTime: number[];
	/**关卡要求*/
	public limitLevel: number;


	/**获取属性值*/
	public getAttr(idx: number): any {
		switch(idx) { 
			default: return;
			case E_CDHangUp.id: return this.id;
			case E_CDHangUp.dropPool: return this.dropPool;
			case E_CDHangUp.dropTime: return this.dropTime;
			case E_CDHangUp.limitLevel: return this.limitLevel;
		}
	}



	/**设置属性值*/
	public setAttr(idx: number, v: any): void {
		switch(idx) { 
			default: break;
			case E_CDHangUp.id: this.id = v; break;
			case E_CDHangUp.dropPool: this.dropPool = v; break;
			case E_CDHangUp.dropTime: this.dropTime = v; break;
			case E_CDHangUp.limitLevel: this.limitLevel = v; break;
		}
	}


	/**数据*/
	public static datas: HashMap<number, CDHangUp> = new HashMap<number, CDHangUp>();



	/**加载数据*/
	public static load(byte: Byte): void{
		const size = byte.readInt32();
		const list : CDHangUp[] = [];
		let i :number;

		for (i = 0; i < size; i++) {
			list[i] = new CDHangUp();
		}
		for (i = 0; i < size; i++) {
			list[i].id = byte.readInt32();
			this.datas.put(list[i].id, list[i]);
		}
		for (i = 0; i < size; i++) {
			list[i].dropPool = [];
			const attrArray = list[i].dropPool;
			const arraySize = byte.readInt32();
			for (let j = 0; j < arraySize; j++) {
				attrArray[j] = byte.readInt32();
			}
		}
		for (i = 0; i < size; i++) {
			list[i].dropTime = [];
			const attrArray = list[i].dropTime;
			const arraySize = byte.readInt32();
			for (let j = 0; j < arraySize; j++) {
				attrArray[j] = byte.readInt32();
			}
		}
		for (i = 0; i < size; i++) {
			list[i].limitLevel = byte.readInt32();
		}
	}


	/** 获取数据*/
	public static getData(id: number): CDHangUp{
		return this.datas ? this.datas.get(id) : null;
	}
}
