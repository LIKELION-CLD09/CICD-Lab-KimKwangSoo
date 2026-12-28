package com.lionbook.project.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import lombok.Getter;
import org.springframework.data.domain.Page;

import java.util.List;

@Schema(description = "페이징 조회 응답")
@Getter
public class PageResponse<T> {

    @Schema(description = "현재 페이지의 조회 결과 목록")
    private final List<T> content;
    @Schema(description = "현재 페이지 번호 (0부터 시작)", example = "0")
    private final int page;
    @Schema(description = "페이지 크기", example = "10")
    private final int size;
    @Schema(description = "전체 개수", example = "7")
    private final long totalElements;
    @Schema(description = "전체 페이지 수", example = "1")
    private final int totalPages;

    public PageResponse(Page<T> p) {
        this.content = p.getContent();
        this.page = p.getNumber();
        this.size = p.getSize();
        this.totalElements = p.getTotalElements();
        this.totalPages = p.getTotalPages();
    }
}
