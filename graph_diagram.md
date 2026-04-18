# Multi-Agent Financial Pipeline — Graph Diagram

```mermaid
---
config:
  flowchart:
    curve: linear
---
graph TD;
	__start__([<p>__start__</p>]):::first
	ocr_worker(ocr_worker)
	csv_worker(csv_worker)
	aggregate(aggregate)
	calc_vat(calc_vat)
	calc_cit(calc_cit)
	__end__([<p>__end__</p>]):::last
	__start__ -.-> csv_worker;
	__start__ -.-> ocr_worker;
	aggregate -.-> __end__;
	aggregate -.-> calc_vat;
	calc_vat -.-> __end__;
	calc_vat -.-> calc_cit;
	csv_worker --> aggregate;
	ocr_worker --> aggregate;
	calc_cit --> __end__;
	classDef default fill:#f2f0ff,line-height:1.2
	classDef first fill-opacity:0
	classDef last fill:#bfb6fc

```
