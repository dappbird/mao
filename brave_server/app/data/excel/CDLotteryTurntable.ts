import { Byte } from '../../api/io/Byte';
import { HashMap } from '../../api/struct/HashMap';


export const enum E_CDLotteryTurntable {
	/**drop.id*/
	id,
	/**类型--1.广告转盘*/
	type,
	/**位置表现*/
	postion,

	/**枚举数量*/
	EnumCount
}



export class CDLotteryTurntable{
	/**drop.id*/
	public id: number;
	/**类型--1.广告转盘*/
	public type: number;
	/**位置表现*/
	public postion: number;


	/**获取属性值*/
	public getAttr(idx: number): any {
		switch(idx) { 
			default: return;
			case E_CDLotteryTurntable.id: return this.id;
			case E_CDLotteryTurntable.type: return this.type;
			case E_CDLotteryTurntable.postion: return this.postion;
		}
	}



	/**设置属性值*/
	public setAttr(idx: number, v: any): void {
		switch(idx) { 
			default: break;
			case E_CDLotteryTurntable.id: this.id = v; break;
			case E_CDLotteryTurntable.type: this.type = v; break;
			case E_CDLotteryTurntable.postion: this.postion = v; break;
		}
	}


	/**数据*/
	public static datas: HashMap<number, CDLotteryTurntable> = new HashMap<number, CDLotteryTurntable>();



	/**加载数据*/
	public static load(byte: Byte): void{
		const size = byte.readInt32();
		const list : CDLotteryTurntable[] = [];
		let i :number;

		for (i = 0; i < size; i++) {
			list[i] = new CDLotteryTurntable();
		}
		for (i = 0; i < size; i++) {
			list[i].id = byte.readInt32();
			this.datas.put(list[i].id, list[i]);
		}
		for (i = 0; i < size; i++) {
			list[i].type = byte.readInt32();
		}
		for (i = 0; i < size; i++) {
			list[i].postion = byte.readInt32();
		}
	}


	/** 获取数据*/
	public static getData(id: number): CDLotteryTurntable{
		return this.datas ? this.datas.get(id) : null;
	}
}
